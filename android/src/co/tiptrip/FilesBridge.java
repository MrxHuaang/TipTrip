package co.tiptrip;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

final class FilesBridge {
    private final Activity activity;
    private final WebView web;
    private String pending;
    private static final int SAVE=41, OPEN=42;

    FilesBridge(Activity activity, WebView web) {
        this.activity=activity;
        this.web=web;
    }

    private void message(String text) {
        activity.runOnUiThread(() -> Toast.makeText(activity,text,Toast.LENGTH_LONG).show());
    }

    @JavascriptInterface public void write(String type,String data) {
        if(!"json".equals(type) && !"csv".equals(type)) return;
        activity.runOnUiThread(() -> {
            if(pending!=null) return;
            pending=data;
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("json".equals(type)?"application/json":"text/csv")
                .putExtra(Intent.EXTRA_TITLE,"TipTrip-"+java.time.LocalDate.now()+"."+type);
            try { activity.startActivityForResult(i,SAVE); }
            catch(RuntimeException e){pending=null;message("No se pudo abrir el selector de archivos.");}
        });
    }

    @JavascriptInterface public void restore() {
        activity.runOnUiThread(() -> {
            try {
                activity.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"),OPEN);
            } catch(RuntimeException e){message("No se pudo abrir el selector de archivos.");}
        });
    }

    void result(int code,int status,Intent intent) {
        if(code!=SAVE && code!=OPEN)return;
        String payload=pending;
        pending=null;
        if(status!=Activity.RESULT_OK || intent==null || intent.getData()==null)return;
        Uri uri=intent.getData();
        if(!"content".equals(uri.getScheme()))return;
        new Thread(()->{
            try {
                if(code==SAVE){
                    if(payload==null){message("Vuelve a exportar el archivo.");return;}
                    try(OutputStream stream=activity.getContentResolver().openOutputStream(uri,"wt")){
                        stream.write(payload.getBytes(StandardCharsets.UTF_8));
                    }
                    message("Archivo guardado");
                } else {
                    try(InputStream in=activity.getContentResolver().openInputStream(uri)){
                        ByteArrayOutputStream buf=new ByteArrayOutputStream();
                        byte[] block=new byte[8192];
                        for(int n;(n=in.read(block))!=-1;){
                            if(buf.size()+n>16*1024*1024)throw new IOException();
                            buf.write(block,0,n);
                        }
                        String text=buf.toString("UTF-8");
                        activity.runOnUiThread(()->web.evaluateJavascript("restoreData("+JSONObject.quote(text)+")",null));
                    }
                }
            } catch(Exception e){message("No se pudo leer o guardar el archivo.");}
        },"Archivos").start();
    }
}
