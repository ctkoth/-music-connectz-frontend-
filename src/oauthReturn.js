// Google only sends people back to an address it has on its list, letter for letter. Its list has musicconnectz.net and not www, and the
// site answers on www, so every sign-in from the Android app was refused (redirect_uri_mismatch) from the day the app began loading www.
// The bare address passes everything on to www, the identity token included, so sending it is enough.
export const googleReturn = (redirect) => String(redirect || "").replace("://www.musicconnectz.net/", "://musicconnectz.net/");
