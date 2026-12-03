/* MombasaFish customer account: the sign-in kept in this browser, and calls to the account functions.
   Customers sign in with a 6-digit code sent to their email. The session is a random token; the server
   keeps only its hash. Used by account.html, the checkout (catalogue.html), track.html and honey.html. */
(function(){
  var SB='https://tcpqbrchpxpshmqprbkv.supabase.co';
  var KEY='sb_publishable_7YLqP3JMq8AFZQl4XF--bw_itOMj1gA';
  var STORE='mf_account_v1';

  function get(){
    try{
      var s=JSON.parse(localStorage.getItem(STORE)||'null');
      if(s&&typeof s.token==='string'&&/^[0-9a-f]{64}$/.test(s.token)&&(!s.exp||new Date(s.exp)>new Date())) return s;
    }catch(e){}
    return null;
  }
  function set(s){
    try{ if(s) localStorage.setItem(STORE,JSON.stringify(s)); else localStorage.removeItem(STORE); }catch(e){}
  }
  function rpc(fn,body){
    return fetch(SB+'/rest/v1/rpc/'+fn,{
      method:'POST',
      headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+KEY},
      body:JSON.stringify(body||{})
    }).then(function(r){
      return r.json().catch(function(){return null;}).then(function(j){
        if(!r.ok){
          var e=new Error((j&&(j.message||j.hint))||'Something went wrong. Try again in a moment.');
          e.status=r.status; throw e;
        }
        return j;
      });
    });
  }
  function call(fn,body){
    var s=get();
    if(!s){ var e=new Error('Please sign in again.'); e.signedOut=true; return Promise.reject(e); }
    body=body||{}; body.p_token=s.token;
    return rpc(fn,body).catch(function(e){
      if(/sign in again|account is closed/i.test(e.message||'')){ set(null); e.signedOut=true; }
      throw e;
    });
  }
  function remember(user){   // keep the details used to fill the checkout
    var s=get(); if(!s||!user) return;
    ['email','name','phone','county','place'].forEach(function(k){ if(k in user) s[k]=user[k]||''; });
    set(s);
  }

  window.MFAccount={
    session:get,
    signedIn:function(){ return !!get(); },
    rpc:rpc,
    call:call,
    remember:remember,
    start:function(res){   // after a correct code
      set({token:res.token,exp:res.expires_at,email:(res.user&&res.user.email)||'',name:(res.user&&res.user.name)||'',
           phone:(res.user&&res.user.phone)||'',county:(res.user&&res.user.county)||'',place:(res.user&&res.user.place)||''});
    },
    addOrder:function(order,code){ return call('mfm_site_add_order',{p_order:order,p_code:code}); },
    signOut:function(everywhere){
      var s=get(); set(null);
      return s?rpc('mfm_site_sign_out',{p_token:s.token,p_everywhere:!!everywhere}).catch(function(){}):Promise.resolve();
    }
  };
})();
