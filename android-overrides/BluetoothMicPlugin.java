package net.musicconnectz.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

// Headsets, earbuds and what is on the USB port, for the page. Since Android 12 an app may only use one once the member has said yes to "Nearby
// devices", and nothing in a web page can put that question. The page asks for it here, on a press, never by itself.
//
// The web engine reads the answer when its audio starts, so a yes given later may not count until the app is opened again. That is
// what restart() is for. A connected headset's name is shown to the person holding the phone and goes nowhere else.
@CapacitorPlugin(
    name = "BluetoothMic",
    permissions = { @Permission(alias = "headset", strings = { Manifest.permission.BLUETOOTH_CONNECT }) }
)
public class BluetoothMicPlugin extends Plugin {

    private boolean allowedAtStart = false;

    @Override
    public void load() {
        allowedAtStart = allowed();
    }

    // Before Android 12 the permission in the manifest is enough and there is nothing to ask.
    private boolean allowed() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || getPermissionState("headset") == PermissionState.GRANTED;
    }

    private static boolean bluetooth(int t) {
        return t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && t == AudioDeviceInfo.TYPE_BLE_HEADSET);
    }

    private static boolean usb(int t) {
        return t == AudioDeviceInfo.TYPE_USB_DEVICE || t == AudioDeviceInfo.TYPE_USB_ACCESSORY
            || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && t == AudioDeviceInfo.TYPE_USB_HEADSET);
    }

    // A device that has no name of its own answers with the phone's.
    private static String name(AudioDeviceInfo d) {
        String n = d.getProductName() == null ? "" : d.getProductName().toString().trim();
        return n.equals(Build.MODEL) ? "" : n;
    }

    // Which headset is on, and whether what is on the USB port has a microphone: some headphones only play over their cable.
    private void devices(JSObject o) {
        boolean connected = false, usbMic = false, usbOut = false;
        String name = "", usbName = "";
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_INPUTS)) {
                if (bluetooth(d.getType())) { connected = true; if (name.isEmpty()) name = name(d); }
                if (usb(d.getType())) { usbMic = true; if (usbName.isEmpty()) usbName = name(d); }
            }
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                if (usb(d.getType())) { usbOut = true; if (usbName.isEmpty()) usbName = name(d); }
            }
        } catch (RuntimeException e) {
            // Some phones refuse the question. Then nothing is claimed about what is connected.
        }
        o.put("connected", connected);
        o.put("name", name);
        o.put("usb", usbMic || usbOut);
        o.put("usbMic", usbMic);
        o.put("usbName", usbName);
    }

    private JSObject now() {
        JSObject o = new JSObject();
        o.put("allowed", allowed());
        o.put("restart", allowed() && !allowedAtStart);
        devices(o);
        return o;
    }

    @PluginMethod
    public void state(PluginCall call) {
        call.resolve(now());
    }

    @PluginMethod
    public void allow(PluginCall call) {
        if (allowed()) call.resolve(now());
        else requestPermissionForAlias("headset", call, "answered");
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        call.resolve(now());
    }

    @PluginMethod
    public void restart(PluginCall call) {
        Intent open = getContext().getPackageManager().getLaunchIntentForPackage(getContext().getPackageName());
        if (open == null) {
            call.reject("The app couldn't open itself again.");
            return;
        }
        call.resolve();
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        new Handler(Looper.getMainLooper()).post(() -> {
            getActivity().startActivity(open);
            Runtime.getRuntime().exit(0);
        });
    }
}
