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

// A Bluetooth headset's mic, for the page. Since Android 12 an app may only use one once the member has said yes to "Nearby
// devices", and nothing in a web page can put that question. The page asks for it here, on a press, never by itself.
//
// The web engine reads the answer when its audio starts, so a yes given later may not count until the app is opened again. That is
// what restart() is for. Nothing here reads a device's name or address, and nothing is recorded: the page does that, as with any mic.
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

    private boolean connected() {
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_INPUTS)) {
                int t = d.getType();
                if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) return true;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && t == AudioDeviceInfo.TYPE_BLE_HEADSET) return true;
            }
        } catch (RuntimeException e) {
            // Some phones refuse the question. Then nothing is claimed about a headset.
        }
        return false;
    }

    private JSObject now() {
        JSObject o = new JSObject();
        o.put("allowed", allowed());
        o.put("restart", allowed() && !allowedAtStart);
        o.put("connected", connected());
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
