package co.tiptrip;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

public final class Shortcuts extends BroadcastReceiver {
    static final String CHANNEL="quick";
    static final int ID=13;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("quick",0);}
    static boolean enabled(Context c){return prefs(c).getBoolean("enabled",false);}
    static boolean allowed(Context c){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=m.getNotificationChannel(CHANNEL);
        return m.areNotificationsEnabled() && (ch==null || ch.getImportance()!=0);
    }
    private static PendingIntent action(Context c,String type,int code){
        Intent i=new Intent(c,Quick.class).setAction(type)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return PendingIntent.getActivity(c,code,i,PendingIntent.FLAG_IMMUTABLE);
    }
    static void update(Context c){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        if(!enabled(c)||!allowed(c)){m.cancel(ID);return;}
        NotificationChannel ch=new NotificationChannel(CHANNEL,"Registro rápido",NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        m.createNotificationChannel(ch);
        Notification n=new Notification.Builder(c,CHANNEL)
          .setSmallIcon(R.drawable.emblem).setColor(0xffa73d2b)
          .setContentTitle("Registro rápido").setContentText("Anota un ingreso o un gasto")
          .setContentIntent(action(c,"Ingreso",1))
          .addAction(new Notification.Action.Builder(null,"+ Ingreso",action(c,"Ingreso",1)).setAuthenticationRequired(true).build())
          .addAction(new Notification.Action.Builder(null,"− Gasto",action(c,"Gasto",2)).setAuthenticationRequired(true).build())
          .setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).build();
        m.notify(ID,n);
    }
    public void onReceive(Context c,Intent i){update(c);}

    // Both activities share this atomic file. Never overwrite a newer quick entry.
    static AtomicFile ledger(Context c){return new AtomicFile(new File(c.getFilesDir(),"ledger.json"));}
    static synchronized String read(Context c){
        try{return new String(ledger(c).readFully(),StandardCharsets.UTF_8);}
        catch(FileNotFoundException e){return "";}
        catch(IOException e){return null;}
    }
    static synchronized boolean save(Context c,String expected,String next){
        if(expected==null || !expected.equals(read(c)))return false;
        AtomicFile f=ledger(c);
        FileOutputStream out=null;
        try{
            new JSONObject(next).getJSONArray("rows");
            out=f.startWrite();
            out.write(next.getBytes(StandardCharsets.UTF_8));
            f.finishWrite(out);
            return true;
        }catch(Exception e){if(out!=null)f.failWrite(out);return false;}
    }
    public static final class Bridge {
        final Main main;
        Bridge(Main a){main=a;}
        @JavascriptInterface public String read(){return Shortcuts.read(main);}
        @JavascriptInterface public boolean save(String before,String next){return Shortcuts.save(main,before,next);}
        @JavascriptInterface public boolean active(){return enabled(main)&&allowed(main);}
        @JavascriptInterface public void toggle(){main.runOnUiThread(()->main.configure(!active()));}
    }
}
