package co.tiptrip;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Typeface;
import android.graphics.drawable.*;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import android.text.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import org.json.*;

public final class Quick extends Activity {
    boolean income;
    EditText amount;
    Spinner category;
    Button submit;
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    GradientDrawable shape(int color,int radius){
        GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(radius));return g;
    }
    protected void onCreate(Bundle state){
        super.onCreate(state);
        income="Ingreso".equals(getIntent().getAction());
        String label=income?"Ingreso":"Gasto";
        setTitle(label);
        setFinishOnTouchOutside(true);
        getWindow().setBackgroundDrawable(new ColorDrawable(0));
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackground(shape(0xfff8f5f2,24));
        box.setPadding(dp(22),dp(18),dp(22),dp(20));
        Typeface font=Typeface.createFromAsset(getAssets(),"funneldisplay.ttf");
        LinearLayout head=new LinearLayout(this);
        TextView title=new TextView(this);
        title.setText(label);title.setTextSize(25);title.setTypeface(font);
        title.setTextColor(0xff351927);title.setGravity(Gravity.CENTER_VERTICAL);
        head.addView(title,new LinearLayout.LayoutParams(0,dp(48),1));
        Button close=new Button(this);
        close.setText("×");close.setContentDescription("Cancelar");close.setTextSize(24);
        close.setPadding(0,0,0,0);close.setBackground(shape(0xffece2df,24));
        close.setOnClickListener(v->finish());head.addView(close,dp(48),dp(48));
        box.addView(head);
        amount=new EditText(this);
        amount.setHint("0");amount.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xffa73d2b));amount.setContentDescription("Monto en pesos");
        amount.setTextSize(33);amount.setTypeface(font);
        amount.setInputType(InputType.TYPE_CLASS_NUMBER);
        amount.setFilters(new InputFilter[]{new InputFilter.LengthFilter(8)});
        amount.setImeOptions(EditorInfo.IME_ACTION_DONE);
        amount.setSingleLine(true);
        amount.setOnEditorActionListener((v,id,event)->{
            if(id!=EditorInfo.IME_ACTION_DONE)return false;
            store();return true;
        });
        LinearLayout field=new LinearLayout(this);
        TextView peso=new TextView(this);peso.setText("$ ");peso.setTextSize(33);peso.setTypeface(font);peso.setTextColor(0xff351927);
        field.addView(peso);field.addView(amount,new LinearLayout.LayoutParams(0,dp(76),1));
        box.addView(field);
        category=new Spinner(this);
        String[] options=income?new String[]{"Pedido","Propina","Incentivo","Otro ingreso"}:
            new String[]{"Gasolina","Parqueadero","Comida","Mantenimiento","Otro gasto"};
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,options);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        category.setAdapter(adapter);
        category.setContentDescription("Categoría");
        box.addView(category,-1,dp(56));
        submit=new Button(this);
        String verb="Guardar "+label.toLowerCase(java.util.Locale.ROOT);
        amount.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            public void onTextChanged(CharSequence s,int start,int before,int count){}
            public void afterTextChanged(Editable text){
                String raw=text.toString();
                submit.setText(raw.matches("[0-9]{1,8}")?"Guardar $"+String.format(java.util.Locale.US,"%,d",Integer.parseInt(raw)).replace(',', '.'):verb);
            }
        });
        submit.setText(verb);submit.setAllCaps(false);
        submit.setTypeface(font);submit.setTextSize(18);
        submit.setBackground(shape(income?0xffa73d2b:0xff181b20,28));
        submit.setTextColor(0xffffffff);submit.setOnClickListener(v->store());
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(54));lp.topMargin=dp(12);
        box.addView(submit,lp);
        setContentView(box);
        getWindow().setLayout(Math.min(dp(380),getResources().getDisplayMetrics().widthPixels-dp(32)),-2);
        amount.requestFocus();
        if(state!=null){amount.setText(state.getString("digits",""));category.setSelection(state.getInt("category"));}
    }
    protected void onSaveInstanceState(Bundle b){
        super.onSaveInstanceState(b);b.putString("digits",amount.getText().toString());b.putInt("category",category.getSelectedItemPosition());
    }
    void store(){
        if(!submit.isEnabled())return;
        String digits=amount.getText().toString();
        if(!digits.matches("[0-9]{1,8}")||Integer.parseInt(digits)==0){amount.setError("Escribe un monto mayor que cero");return;}
        submit.setEnabled(false);
        int value=Integer.parseInt(digits)*(income?1:-1);
        String type=category.getSelectedItem().toString();
        LocalDateTime now=LocalDateTime.now();
        new Thread(()->{
            boolean ok=false;
            try{
                String before=Shortcuts.read(this);
                JSONObject data=new JSONObject(before);
                JSONArray old=data.getJSONArray("rows");
                JSONArray row=new JSONArray().put(now.format(DateTimeFormatter.ofPattern("HH:mm",java.util.Locale.ROOT)))
                    .put(type).put(value).put(now.toLocalDate().toString()).put("");
                JSONArray rows=new JSONArray().put(row);
                for(int i=0;i<old.length();i++)rows.put(old.get(i));
                data.put("rows",rows);
                ok=Shortcuts.save(this,before,data.toString());
            }catch(Exception ignored){}
            boolean saved=ok;
            runOnUiThread(()->{
                if(saved){
                    Toast.makeText(this,type+" · $"+String.format(java.util.Locale.US,"%,d",Math.abs(value)).replace(',','.'),Toast.LENGTH_SHORT).show();
                    finish();
                }else{submit.setEnabled(true);amount.setError("No se guardó. Intenta de nuevo.");}
            });
        }).start();
    }
}
