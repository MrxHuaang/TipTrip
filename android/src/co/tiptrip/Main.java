package co.tiptrip;
import android.app.Activity;
import android.view.*;
import android.os.*;
import android.webkit.*;
import android.graphics.Insets;
import android.net.Uri;
import java.io.*;
public final class Main extends Activity {
 private WebView web;
 private FilesBridge files;
 protected void onCreate(Bundle b) {
  super.onCreate(b);
  getWindow().setStatusBarColor(0xfff8f5f2);
  getWindow().setNavigationBarColor(0xfff8f5f2);
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  web=new WebView(this);
  web.setBackgroundColor(0xfff8f5f2);
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  s.setBlockNetworkLoads(true);
  files=new FilesBridge(this,web);
  web.addJavascriptInterface(new Shortcuts.Bridge(this),"QuickLog");
  web.addJavascriptInterface(files,"Android");
  web.setWebChromeClient(new WebChromeClient(){
    public boolean onJsConfirm(WebView v,String url,String msg,JsResult result){
     new android.app.AlertDialog.Builder(Main.this).setTitle("Restaurar copia").setMessage(msg)
      .setNegativeButton("Cancelar",(d,i)->result.cancel()).setPositiveButton("Restaurar",(d,i)->result.confirm())
      .setOnCancelListener(d->result.cancel()).show();
     return true;
    }
    public boolean onJsAlert(WebView v,String url,String msg,JsResult result){
     new android.app.AlertDialog.Builder(Main.this).setTitle("TipTrip").setMessage(msg)
      .setPositiveButton("Listo",(d,i)->result.confirm()).setOnCancelListener(d->result.confirm()).show();
     return true;
    }
  });
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    Uri uri=req.getUrl();String path=uri.getPath();
    if("https".equals(uri.getScheme()) && "tiptrip.invalid".equals(uri.getHost()) && path!=null && path.matches("/(index[.]html|app[.]js|[a-z]+[.](svg|ttf))")){
     String type=path.endsWith(".js")?"application/javascript":path.endsWith(".html")?"text/html":path.endsWith(".svg")?"image/svg+xml":"font/ttf";
     try{return new WebResourceResponse(type,path.endsWith(".ttf")?null:"utf-8",getAssets().open(path.substring(1)));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  setContentView(web);
  if(Build.VERSION.SDK_INT>=35)web.setOnApplyWindowInsetsListener((v,i)->{Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(a.left,a.top,a.right,a.bottom);return i;});
  web.loadUrl("https://tiptrip.invalid/index.html");
 }
 protected void onActivityResult(int code,int status,android.content.Intent data){super.onActivityResult(code,status,data);files.result(code,status,data);}
 public void onBackPressed(){
  web.evaluateJavascript("window.backAction && backAction()",result->{if(!"true".equals(result))moveTaskToBack(true);});
 }

 void refresh(){if(web!=null)web.evaluateJavascript("window.syncQuick && syncQuick()",null);}
 void configure(boolean on){
  Shortcuts.prefs(this).edit().putBoolean("enabled",on).apply();
  if(on && !Shortcuts.allowed(this)){
   if(Build.VERSION.SDK_INT>=33 && !Shortcuts.prefs(this).getBoolean("asked",false)){
    Shortcuts.prefs(this).edit().putBoolean("asked",true).apply();
    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},42);
   }else{
    startActivity(new android.content.Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
     .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));
   }
  }else{Shortcuts.update(this);refresh();}
 }
 public void onRequestPermissionsResult(int code,String[] p,int[] results){
  super.onRequestPermissionsResult(code,p,results);
  if(code==42){Shortcuts.update(this);refresh();}
 }
 protected void onResume(){super.onResume();Shortcuts.update(this);refresh();}

 protected void onDestroy(){web.destroy();super.onDestroy();}
}
