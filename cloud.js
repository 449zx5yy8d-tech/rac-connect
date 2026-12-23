import {firebaseConfig} from './firebase-config.js';
const panel=document.getElementById('account');
async function init(){
 if(!firebaseConfig.projectId){panel.textContent='共有設定待ち：Firebaseの設定が必要です。';return;}
 const base='https://www.gstatic.com/firebasejs/10.14.1/';
 const [{initializeApp},A,F,S]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js'),import(base+'firebase-storage.js')]);
 const app=initializeApp(firebaseConfig),auth=A.getAuth(app),db=F.getFirestore(app);let unsub,memberUnsub,epoch=0; const storage=S.getStorage(app);
 const status=msg=>{const e=document.getElementById('cloudStatus');if(e)e.textContent=msg};
 window.racCloud={ready:false,photoReady:false,uid:()=>auth.currentUser?.uid,
 photos:async(cursor)=>S.list(S.ref(storage,'photos'),{maxResults:20,...(cursor?{pageToken:cursor}:{})}),
 photoPage:async(folder,cursor)=>S.list(folder,{maxResults:24,...(cursor?{pageToken:cursor}:{})}),
 photoBlob:r=>S.getBlob(r,512000),
 photoPut:(blob,date)=>S.uploadBytes(S.ref(storage,'photos/'+auth.currentUser.uid+'/'+date+'_'+Date.now()+'_'+crypto.randomUUID()+'.jpg'),blob,{contentType:'image/jpeg',cacheControl:'private,max-age=300'}),
 photoDelete:r=>S.deleteObject(r),save:e=>F.setDoc(F.doc(db,'events',e.id),{...e,updatedBy:auth.currentUser.uid,updatedAt:F.serverTimestamp()}),remove:id=>F.deleteDoc(F.doc(db,'events',id))};
 function clear(){window.racCloud.ready=false;window.racCloud.photoReady=false;events=[];if(tab==='gallery')render();if(tab==='calendar'||tab==='home')render();}
 A.onAuthStateChanged(auth,user=>{epoch++;const token=epoch;unsub?.();memberUnsub?.();clear();panel.replaceChildren();
 if(!user){panel.innerHTML='<form id="login"><b>RAC 会員ログイン</b><input id="email" type="email" placeholder="メールアドレス" required><input id="password" type="password" placeholder="パスワード" required><button class="primary">ログイン</button></form><p id="cloudStatus" role="status"></p>';document.getElementById('login').onsubmit=async e=>{e.preventDefault();try{await A.signInWithEmailAndPassword(auth,document.getElementById('email').value,document.getElementById('password').value)}catch(e){status('ログインできません。登録情報を確認してください。')}};return;}
 const b=document.createElement('button');b.textContent='ログアウト';b.onclick=()=>A.signOut(auth);const info=document.createElement('p');info.textContent=user.email;const st=document.createElement('p');st.id='cloudStatus';st.textContent='会員権限を確認中';panel.append(info,b,st);
 memberUnsub=F.onSnapshot(F.doc(db,'members',user.uid),snap=>{if(token!==epoch)return;unsub?.();clear();if(!snap.exists()||snap.data().active!==true){status('管理者による会員登録が必要です');return;}window.racCloud.photoReady=true;if(tab==='gallery')render();unsub=F.onSnapshot(F.collection(db,'events'),snap=>{if(token!==epoch)return;window.racCloud.ready=true;events=snap.docs.map(d=>({...d.data(),id:d.id}));status(snap.metadata.hasPendingWrites?'同期中':'共有カレンダー接続中');if(tab==='home'||(tab==='calendar'&&!document.querySelector('#main form :focus')))render();},e=>{clear();status('共有接続エラー：'+e.code)});},e=>{clear();status('会員確認エラー：'+e.code)});
 });
}
init().catch(e=>{panel.textContent='共有機能の起動に失敗しました：'+e.message});
