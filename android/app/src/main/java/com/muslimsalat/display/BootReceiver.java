package com.muslimsalat.display;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Brings the prayer times screen back after the TV box restarts (Fire TV and Android TV up to 9 allow this). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(open);
        } catch (RuntimeException ignored) {
            // Android 10+ blocks starting from the background unless the user allowed it; the launcher still works.
        }
    }
}
