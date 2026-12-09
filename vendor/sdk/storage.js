import{C as oe,D as ie,F as ae,G as ue,I as ce,K as z,c as ee,f as te,p as ne,w as O,x as $,y as se,z as re}from"./comum-JBRIUQL3.js";var pe="firebasestorage.googleapis.com",me="storageBucket",xe=120*1e3,Ne=600*1e3;var l=class e extends ne{constructor(t,n,s=0){super(j(t),`Firebase Storage: ${n} (${j(t)})`),this.status_=s,this.customData={serverResponse:null},this._baseMessage=this.message,Object.setPrototypeOf(this,e.prototype)}get status(){return this.status_}set status(t){this.status_=t}_codeEquals(t){return j(t)===this.code}get serverResponse(){return this.customData.serverResponse}set serverResponse(t){this.customData.serverResponse=t,this.customData.serverResponse?this.message=`${this._baseMessage}
${this.customData.serverResponse}`:this.message=this._baseMessage}},h;(function(e){e.UNKNOWN="unknown",e.OBJECT_NOT_FOUND="object-not-found",e.BUCKET_NOT_FOUND="bucket-not-found",e.PROJECT_NOT_FOUND="project-not-found",e.QUOTA_EXCEEDED="quota-exceeded",e.UNAUTHENTICATED="unauthenticated",e.UNAUTHORIZED="unauthorized",e.UNAUTHORIZED_APP="unauthorized-app",e.RETRY_LIMIT_EXCEEDED="retry-limit-exceeded",e.INVALID_CHECKSUM="invalid-checksum",e.CANCELED="canceled",e.INVALID_EVENT_NAME="invalid-event-name",e.INVALID_URL="invalid-url",e.INVALID_DEFAULT_BUCKET="invalid-default-bucket",e.NO_DEFAULT_BUCKET="no-default-bucket",e.CANNOT_SLICE_BLOB="cannot-slice-blob",e.SERVER_FILE_WRONG_SIZE="server-file-wrong-size",e.NO_DOWNLOAD_URL="no-download-url",e.INVALID_ARGUMENT="invalid-argument",e.INVALID_ARGUMENT_COUNT="invalid-argument-count",e.APP_DELETED="app-deleted",e.INVALID_ROOT_OPERATION="invalid-root-operation",e.INVALID_FORMAT="invalid-format",e.INTERNAL_ERROR="internal-error",e.UNSUPPORTED_ENVIRONMENT="unsupported-environment"})(h||(h={}));function j(e){return"storage/"+e}function Y(){let e="An unknown error occurred, please check the error payload for server response.";return new l(h.UNKNOWN,e)}function ve(e){return new l(h.OBJECT_NOT_FOUND,"Object '"+e+"' does not exist.")}function De(e){return new l(h.QUOTA_EXCEEDED,"Quota for bucket '"+e+"' exceeded, please view quota on https://firebase.google.com/pricing/.")}function Le(){let e="User is not authenticated, please authenticate using Firebase Authentication and try again.";return new l(h.UNAUTHENTICATED,e)}function Be(){return new l(h.UNAUTHORIZED_APP,"This app does not have permission to access Firebase Storage on this project.")}function qe(e){return new l(h.UNAUTHORIZED,"User does not have permission to access '"+e+"'.")}function Me(){return new l(h.RETRY_LIMIT_EXCEEDED,"Max retry time for operation exceeded, please try again.")}function Fe(){return new l(h.CANCELED,"User canceled the upload/download.")}function He(e){return new l(h.INVALID_URL,"Invalid URL '"+e+"'.")}function $e(e){return new l(h.INVALID_DEFAULT_BUCKET,"Invalid default bucket '"+e+"'.")}function ze(){return new l(h.NO_DEFAULT_BUCKET,"No default bucket found. Did you set the '"+me+"' property when initializing the app?")}function je(){return new l(h.CANNOT_SLICE_BLOB,"Cannot slice blob for upload. Please retry the upload.")}function Ge(){return new l(h.NO_DOWNLOAD_URL,"The given file does not have any download URLs.")}function We(e){return new l(h.UNSUPPORTED_ENVIRONMENT,`${e} is missing. Make sure to install the required polyfills. See https://firebase.google.com/docs/web/environments-js-sdk#polyfills for more information.`)}function G(e){return new l(h.INVALID_ARGUMENT,e)}function ge(){return new l(h.APP_DELETED,"The Firebase app was deleted.")}function Ve(e){return new l(h.INVALID_ROOT_OPERATION,"The operation '"+e+"' cannot be performed on a root reference, create a non-root reference using child, such as .child('file.png').")}function C(e,t){return new l(h.INVALID_FORMAT,"String does not match format '"+e+"': "+t)}function P(e){throw new l(h.INTERNAL_ERROR,"Internal error: "+e)}var b=class e{constructor(t,n){this.bucket=t,this.path_=n}get path(){return this.path_}get isRoot(){return this.path.length===0}fullServerUrl(){let t=encodeURIComponent;return"/b/"+t(this.bucket)+"/o/"+t(this.path)}bucketOnlyServerUrl(){return"/b/"+encodeURIComponent(this.bucket)+"/o"}static makeFromBucketSpec(t,n){let s;try{s=e.makeFromUrl(t,n)}catch{return new e(t,"")}if(s.path==="")return s;throw $e(t)}static makeFromUrl(t,n){let s=null,r="([A-Za-z0-9.\\-_]+)";function o(p){p.path.charAt(p.path.length-1)==="/"&&(p.path_=p.path_.slice(0,-1))}let i="(/(.*))?$",a=new RegExp("^gs://"+r+i,"i"),u={bucket:1,path:3};function c(p){p.path_=decodeURIComponent(p.path)}let d="v[A-Za-z0-9_]+",g=n.replace(/[.]/g,"\\."),m="(/([^?#]*).*)?$",R=new RegExp(`^https?://${g}/${d}/b/${r}/o${m}`,"i"),T={bucket:1,path:3},y=n===pe?"(?:storage.googleapis.com|storage.cloud.google.com)":n,_="([^?#]*)",A=new RegExp(`^https?://${y}/${r}/${_}`,"i"),k=[{regex:a,indices:u,postModify:o},{regex:R,indices:T,postModify:c},{regex:A,indices:{bucket:1,path:2},postModify:c}];for(let p=0;p<k.length;p++){let D=k[p],F=D.regex.exec(t);if(F){let Ce=F[D.indices.bucket],H=F[D.indices.path];H||(H=""),s=new e(Ce,H),D.postModify(s);break}}if(s==null)throw He(t);return s}},W=class{constructor(t){this.promise_=Promise.reject(t)}getPromise(){return this.promise_}cancel(t=!1){}};function Xe(e,t,n){let s=1,r=null,o=null,i=!1,a=0;function u(){return a===2}let c=!1;function d(..._){c||(c=!0,t.apply(null,_))}function g(_){r=setTimeout(()=>{r=null,e(R,u())},_)}function m(){o&&clearTimeout(o)}function R(_,...A){if(c){m();return}if(_){m(),d.call(null,_,...A);return}if(u()||i){m(),d.call(null,_,...A);return}s<64&&(s*=2);let k;a===1?(a=2,k=0):k=(s+Math.random())*1e3,g(k)}let T=!1;function y(_){T||(T=!0,m(),!c&&(r!==null?(_||(a=2),clearTimeout(r),g(0)):_||(a=1)))}return g(0),o=setTimeout(()=>{i=!0,y(!0)},n),y}function Ke(e){e(!1)}function Ye(e){return e!==void 0}function Ze(e){return typeof e=="object"&&!Array.isArray(e)}function Z(e){return typeof e=="string"||e instanceof String}function le(e){return J()&&e instanceof Blob}function J(){return typeof Blob<"u"}function he(e,t,n,s){if(s<t)throw G(`Invalid value for '${e}'. Expected ${t} or greater.`);if(s>n)throw G(`Invalid value for '${e}'. Expected ${n} or less.`)}function M(e,t,n){let s=t;return n==null&&(s=`https://${t}`),`${n}://${s}/v0${e}`}function be(e){let t=encodeURIComponent,n="?";for(let s in e)if(e.hasOwnProperty(s)){let r=t(s)+"="+t(e[s]);n=n+r+"&"}return n=n.slice(0,-1),n}var U;(function(e){e[e.NO_ERROR=0]="NO_ERROR",e[e.NETWORK_ERROR=1]="NETWORK_ERROR",e[e.ABORT=2]="ABORT"})(U||(U={}));function Je(e,t){let n=e>=500&&e<600,r=[408,429].indexOf(e)!==-1,o=t.indexOf(e)!==-1;return n||r||o}var V=class{constructor(t,n,s,r,o,i,a,u,c,d,g,m=!0,R=!1){this.url_=t,this.method_=n,this.headers_=s,this.body_=r,this.successCodes_=o,this.additionalRetryCodes_=i,this.callback_=a,this.errorCallback_=u,this.timeout_=c,this.progressCallback_=d,this.connectionFactory_=g,this.retry=m,this.isUsingEmulator=R,this.pendingConnection_=null,this.backoffId_=null,this.canceled_=!1,this.appDelete_=!1,this.promise_=new Promise((T,y)=>{this.resolve_=T,this.reject_=y,this.start_()})}start_(){let t=(s,r)=>{if(r){s(!1,new I(!1,null,!0));return}let o=this.connectionFactory_();this.pendingConnection_=o;let i=a=>{let u=a.loaded,c=a.lengthComputable?a.total:-1;this.progressCallback_!==null&&this.progressCallback_(u,c)};this.progressCallback_!==null&&o.addUploadProgressListener(i),o.send(this.url_,this.method_,this.isUsingEmulator,this.body_,this.headers_).then(()=>{this.progressCallback_!==null&&o.removeUploadProgressListener(i),this.pendingConnection_=null;let a=o.getErrorCode()===U.NO_ERROR,u=o.getStatus();if(!a||Je(u,this.additionalRetryCodes_)&&this.retry){let d=o.getErrorCode()===U.ABORT;s(!1,new I(!1,null,d));return}let c=this.successCodes_.indexOf(u)!==-1;s(!0,new I(c,o))})},n=(s,r)=>{let o=this.resolve_,i=this.reject_,a=r.connection;if(r.wasSuccessCode)try{let u=this.callback_(a,a.getResponse());Ye(u)?o(u):o()}catch(u){i(u)}else if(a!==null){let u=Y();u.serverResponse=a.getErrorText(),this.errorCallback_?i(this.errorCallback_(a,u)):i(u)}else if(r.canceled){let u=this.appDelete_?ge():Fe();i(u)}else{let u=Me();i(u)}};this.canceled_?n(!1,new I(!1,null,!0)):this.backoffId_=Xe(t,n,this.timeout_)}getPromise(){return this.promise_}cancel(t){this.canceled_=!0,this.appDelete_=t||!1,this.backoffId_!==null&&Ke(this.backoffId_),this.pendingConnection_!==null&&this.pendingConnection_.abort()}},I=class{constructor(t,n,s){this.wasSuccessCode=t,this.connection=n,this.canceled=!!s}};function Qe(e,t){t!==null&&t.length>0&&(e.Authorization="Firebase "+t)}function et(e,t){e["X-Firebase-Storage-Version"]="webjs/"+(t??"AppManager")}function tt(e,t){t&&(e["X-Firebase-GMPID"]=t)}function nt(e,t){t!==null&&(e["X-Firebase-AppCheck"]=t)}function st(e,t,n,s,r,o,i=!0,a=!1){let u=be(e.urlParams),c=e.url+u,d=Object.assign({},e.headers);return tt(d,t),Qe(d,n),et(d,o),nt(d,s),new V(c,e.method,d,e.body,e.successCodes,e.additionalRetryCodes,e.handler,e.errorHandler,e.timeout,e.progressCallback,r,i,a)}function rt(){return typeof BlobBuilder<"u"?BlobBuilder:typeof WebKitBlobBuilder<"u"?WebKitBlobBuilder:void 0}function ot(...e){let t=rt();if(t!==void 0){let n=new t;for(let s=0;s<e.length;s++)n.append(e[s]);return n.getBlob()}else{if(J())return new Blob(e);throw new l(h.UNSUPPORTED_ENVIRONMENT,"This browser doesn't seem to support creating Blobs")}}function it(e,t,n){return e.webkitSlice?e.webkitSlice(t,n):e.mozSlice?e.mozSlice(t,n):e.slice?e.slice(t,n):null}function at(e){if(typeof atob>"u")throw We("base-64");return atob(e)}var w={RAW:"raw",BASE64:"base64",BASE64URL:"base64url",DATA_URL:"data_url"},x=class{constructor(t,n){this.data=t,this.contentType=n||null}};function ut(e,t){switch(e){case w.RAW:return new x(Re(t));case w.BASE64:case w.BASE64URL:return new x(Te(e,t));case w.DATA_URL:return new x(lt(t),ht(t))}throw Y()}function Re(e){let t=[];for(let n=0;n<e.length;n++){let s=e.charCodeAt(n);if(s<=127)t.push(s);else if(s<=2047)t.push(192|s>>6,128|s&63);else if((s&64512)===55296)if(!(n<e.length-1&&(e.charCodeAt(n+1)&64512)===56320))t.push(239,191,189);else{let o=s,i=e.charCodeAt(++n);s=65536|(o&1023)<<10|i&1023,t.push(240|s>>18,128|s>>12&63,128|s>>6&63,128|s&63)}else(s&64512)===56320?t.push(239,191,189):t.push(224|s>>12,128|s>>6&63,128|s&63)}return new Uint8Array(t)}function ct(e){let t;try{t=decodeURIComponent(e)}catch{throw C(w.DATA_URL,"Malformed data URL.")}return Re(t)}function Te(e,t){switch(e){case w.BASE64:{let r=t.indexOf("-")!==-1,o=t.indexOf("_")!==-1;if(r||o)throw C(e,"Invalid character '"+(r?"-":"_")+"' found: is it base64url encoded?");break}case w.BASE64URL:{let r=t.indexOf("+")!==-1,o=t.indexOf("/")!==-1;if(r||o)throw C(e,"Invalid character '"+(r?"+":"/")+"' found: is it base64 encoded?");t=t.replace(/-/g,"+").replace(/_/g,"/");break}}let n;try{n=at(t)}catch(r){throw r.message.includes("polyfill")?r:C(e,"Invalid character found")}let s=new Uint8Array(n.length);for(let r=0;r<n.length;r++)s[r]=n.charCodeAt(r);return s}var B=class{constructor(t){this.base64=!1,this.contentType=null;let n=t.match(/^data:([^,]+)?,/);if(n===null)throw C(w.DATA_URL,"Must be formatted 'data:[<mediatype>][;base64],<data>");let s=n[1]||null;s!=null&&(this.base64=dt(s,";base64"),this.contentType=this.base64?s.substring(0,s.length-7):s),this.rest=t.substring(t.indexOf(",")+1)}};function lt(e){let t=new B(e);return t.base64?Te(w.BASE64,t.rest):ct(t.rest)}function ht(e){return new B(e).contentType}function dt(e,t){return e.length>=t.length?e.substring(e.length-t.length)===t:!1}var q=class e{constructor(t,n){let s=0,r="";le(t)?(this.data_=t,s=t.size,r=t.type):t instanceof ArrayBuffer?(n?this.data_=new Uint8Array(t):(this.data_=new Uint8Array(t.byteLength),this.data_.set(new Uint8Array(t))),s=this.data_.length):t instanceof Uint8Array&&(n?this.data_=t:(this.data_=new Uint8Array(t.length),this.data_.set(t)),s=t.length),this.size_=s,this.type_=r}size(){return this.size_}type(){return this.type_}slice(t,n){if(le(this.data_)){let s=this.data_,r=it(s,t,n);return r===null?null:new e(r)}else{let s=new Uint8Array(this.data_.buffer,t,n-t);return new e(s,!0)}}static getBlob(...t){if(J()){let n=t.map(s=>s instanceof e?s.data_:s);return new e(ot.apply(null,n))}else{let n=t.map(i=>Z(i)?ut(w.RAW,i).data:i.data_),s=0;n.forEach(i=>{s+=i.byteLength});let r=new Uint8Array(s),o=0;return n.forEach(i=>{for(let a=0;a<i.length;a++)r[o++]=i[a]}),new e(r,!0)}}uploadData(){return this.data_}};function ke(e){let t;try{t=JSON.parse(e)}catch{return null}return Ze(t)?t:null}function ft(e){if(e.length===0)return null;let t=e.lastIndexOf("/");return t===-1?"":e.slice(0,t)}function _t(e,t){let n=t.split("/").filter(s=>s.length>0).join("/");return e.length===0?n:e+"/"+n}function we(e){let t=e.lastIndexOf("/",e.length-2);return t===-1?e:e.slice(t+1)}function pt(e,t){return t}var f=class{constructor(t,n,s,r){this.server=t,this.local=n||t,this.writable=!!s,this.xform=r||pt}},L=null;function mt(e){return!Z(e)||e.length<2?e:we(e)}function ye(){if(L)return L;let e=[];e.push(new f("bucket")),e.push(new f("generation")),e.push(new f("metageneration")),e.push(new f("name","fullPath",!0));function t(o,i){return mt(i)}let n=new f("name");n.xform=t,e.push(n);function s(o,i){return i!==void 0?Number(i):i}let r=new f("size");return r.xform=s,e.push(r),e.push(new f("timeCreated")),e.push(new f("updated")),e.push(new f("md5Hash",null,!0)),e.push(new f("cacheControl",null,!0)),e.push(new f("contentDisposition",null,!0)),e.push(new f("contentEncoding",null,!0)),e.push(new f("contentLanguage",null,!0)),e.push(new f("contentType",null,!0)),e.push(new f("metadata","customMetadata",!0)),L=e,L}function gt(e,t){function n(){let s=e.bucket,r=e.fullPath,o=new b(s,r);return t._makeStorageReference(o)}Object.defineProperty(e,"ref",{get:n})}function bt(e,t,n){let s={};s.type="file";let r=n.length;for(let o=0;o<r;o++){let i=n[o];s[i.local]=i.xform(s,t[i.server])}return gt(s,e),s}function Ee(e,t,n){let s=ke(t);return s===null?null:bt(e,s,n)}function Rt(e,t,n,s){let r=ke(t);if(r===null||!Z(r.downloadTokens))return null;let o=r.downloadTokens;if(o.length===0)return null;let i=encodeURIComponent;return o.split(",").map(c=>{let d=e.bucket,g=e.fullPath,m="/b/"+i(d)+"/o/"+i(g),R=M(m,n,s),T=be({alt:"media",token:c});return R+T})[0]}function Tt(e,t){let n={},s=t.length;for(let r=0;r<s;r++){let o=t[r];o.writable&&(n[o.server]=e[o.local])}return JSON.stringify(n)}var N=class{constructor(t,n,s,r){this.url=t,this.method=n,this.handler=s,this.timeout=r,this.urlParams={},this.headers={},this.body=null,this.errorHandler=null,this.progressCallback=null,this.successCodes=[200],this.additionalRetryCodes=[]}};function Ue(e){if(!e)throw Y()}function kt(e,t){function n(s,r){let o=Ee(e,r,t);return Ue(o!==null),o}return n}function wt(e,t){function n(s,r){let o=Ee(e,r,t);return Ue(o!==null),Rt(o,r,e.host,e._protocol)}return n}function Ae(e){function t(n,s){let r;return n.getStatus()===401?n.getErrorText().includes("Firebase App Check token is invalid")?r=Be():r=Le():n.getStatus()===402?r=De(e.bucket):n.getStatus()===403?r=qe(e.path):r=s,r.status=n.getStatus(),r.serverResponse=s.serverResponse,r}return t}function Oe(e){let t=Ae(e);function n(s,r){let o=t(s,r);return s.getStatus()===404&&(o=ve(e.path)),o.serverResponse=r.serverResponse,o}return n}function yt(e,t,n){let s=t.fullServerUrl(),r=M(s,e.host,e._protocol),o="GET",i=e.maxOperationRetryTime,a=new N(r,o,wt(e,n),i);return a.errorHandler=Oe(t),a}function Et(e,t){let n=t.fullServerUrl(),s=M(n,e.host,e._protocol),r="DELETE",o=e.maxOperationRetryTime;function i(u,c){}let a=new N(s,r,i,o);return a.successCodes=[200,204],a.errorHandler=Oe(t),a}function Ut(e,t){return e&&e.contentType||t&&t.type()||"application/octet-stream"}function At(e,t,n){let s=Object.assign({},n);return s.fullPath=e.path,s.size=t.size(),s.contentType||(s.contentType=Ut(null,t)),s}function Ot(e,t,n,s,r){let o=t.bucketOnlyServerUrl(),i={"X-Goog-Upload-Protocol":"multipart"};function a(){let k="";for(let p=0;p<2;p++)k=k+Math.random().toString().slice(2);return k}let u=a();i["Content-Type"]="multipart/related; boundary="+u;let c=At(t,s,r),d=Tt(c,n),g="--"+u+`\r
Content-Type: application/json; charset=utf-8\r
\r
`+d+`\r
--`+u+`\r
Content-Type: `+c.contentType+`\r
\r
`,m=`\r
--`+u+"--",R=q.getBlob(g,s,m);if(R===null)throw je();let T={name:c.fullPath},y=M(o,e.host,e._protocol),_="POST",A=e.maxUploadRetryTime,E=new N(y,_,kt(e,n),A);return E.urlParams=T,E.headers=i,E.body=R.uploadData(),E.errorHandler=Ae(t),E}var Wt=256*1024;var X=class{constructor(){this.sent_=!1,this.xhr_=new XMLHttpRequest,this.initXhr(),this.errorCode_=U.NO_ERROR,this.sendPromise_=new Promise(t=>{this.xhr_.addEventListener("abort",()=>{this.errorCode_=U.ABORT,t()}),this.xhr_.addEventListener("error",()=>{this.errorCode_=U.NETWORK_ERROR,t()}),this.xhr_.addEventListener("load",()=>{t()})})}send(t,n,s,r,o){if(this.sent_)throw P("cannot .send() more than once");if($(t)&&s&&(this.xhr_.withCredentials=!0),this.sent_=!0,this.xhr_.open(n,t,!0),o!==void 0)for(let i in o)o.hasOwnProperty(i)&&this.xhr_.setRequestHeader(i,o[i].toString());return r!==void 0?this.xhr_.send(r):this.xhr_.send(),this.sendPromise_}getErrorCode(){if(!this.sent_)throw P("cannot .getErrorCode() before sending");return this.errorCode_}getStatus(){if(!this.sent_)throw P("cannot .getStatus() before sending");try{return this.xhr_.status}catch{return-1}}getResponse(){if(!this.sent_)throw P("cannot .getResponse() before sending");return this.xhr_.response}getErrorText(){if(!this.sent_)throw P("cannot .getErrorText() before sending");return this.xhr_.statusText}abort(){this.xhr_.abort()}getResponseHeader(t){return this.xhr_.getResponseHeader(t)}addUploadProgressListener(t){this.xhr_.upload!=null&&this.xhr_.upload.addEventListener("progress",t)}removeUploadProgressListener(t){this.xhr_.upload!=null&&this.xhr_.upload.removeEventListener("progress",t)}},K=class extends X{initXhr(){this.xhr_.responseType="text"}};function Q(){return new K}var S=class e{constructor(t,n){this._service=t,n instanceof b?this._location=n:this._location=b.makeFromUrl(n,t.host)}toString(){return"gs://"+this._location.bucket+"/"+this._location.path}_newRef(t,n){return new e(t,n)}get root(){let t=new b(this._location.bucket,"");return this._newRef(this._service,t)}get bucket(){return this._location.bucket}get fullPath(){return this._location.path}get name(){return we(this._location.path)}get storage(){return this._service}get parent(){let t=ft(this._location.path);if(t===null)return null;let n=new b(this._location.bucket,t);return new e(this._service,n)}_throwIfRoot(t){if(this._location.path==="")throw Ve(t)}};function It(e,t,n){e._throwIfRoot("uploadBytes");let s=Ot(e.storage,e._location,ye(),new q(t,!0),n);return e.storage.makeRequestWithTokens(s,Q).then(r=>({metadata:r,ref:e}))}function St(e){e._throwIfRoot("getDownloadURL");let t=yt(e.storage,e._location,ye());return e.storage.makeRequestWithTokens(t,Q).then(n=>{if(n===null)throw Ge();return n})}function Pt(e){e._throwIfRoot("deleteObject");let t=Et(e.storage,e._location);return e.storage.makeRequestWithTokens(t,Q)}function Ct(e,t){let n=_t(e._location.path,t),s=new b(e._location.bucket,n);return new S(e.storage,s)}function xt(e){return/^[A-Za-z]+:\/\//.test(e)}function Nt(e,t){return new S(e,t)}function Ie(e,t){if(e instanceof v){let n=e;if(n._bucket==null)throw ze();let s=new S(n,n._bucket);return t!=null?Ie(s,t):s}else return t!==void 0?Ct(e,t):e}function vt(e,t){if(t&&xt(t)){if(e instanceof v)return Nt(e,t);throw G("To use ref(service, url), the first argument must be a Storage instance.")}else return Ie(e,t)}function de(e,t){let n=t?.[me];return n==null?null:b.makeFromBucketSpec(n,e)}function Dt(e,t,n,s={}){e.host=`${t}:${n}`;let r=$(t);r&&se(`https://${e.host}/b`).catch(()=>{}),e._isUsingEmulator=!0,e._protocol=r?"https":"http";let{mockUserToken:o}=s;o&&(e._overrideAuthToken=typeof o=="string"?o:te(o,e.app.options.projectId))}var v=class{constructor(t,n,s,r,o,i=!1){this.app=t,this._authProvider=n,this._appCheckProvider=s,this._url=r,this._firebaseVersion=o,this._isUsingEmulator=i,this._bucket=null,this._host=pe,this._protocol="https",this._appId=null,this._deleted=!1,this._maxOperationRetryTime=xe,this._maxUploadRetryTime=Ne,this._requests=new Set,r!=null?this._bucket=b.makeFromBucketSpec(r,this._host):this._bucket=de(this._host,this.app.options)}get host(){return this._host}set host(t){this._host=t,this._url!=null?this._bucket=b.makeFromBucketSpec(this._url,t):this._bucket=de(t,this.app.options)}get maxUploadRetryTime(){return this._maxUploadRetryTime}set maxUploadRetryTime(t){he("time",0,Number.POSITIVE_INFINITY,t),this._maxUploadRetryTime=t}get maxOperationRetryTime(){return this._maxOperationRetryTime}set maxOperationRetryTime(t){he("time",0,Number.POSITIVE_INFINITY,t),this._maxOperationRetryTime=t}async _getAuthToken(){if(this._overrideAuthToken)return this._overrideAuthToken;let t=this._authProvider.getImmediate({optional:!0});if(t){let n=await t.getToken();if(n!==null)return n.accessToken}return null}async _getAppCheckToken(){if(ae(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;let t=this._appCheckProvider.getImmediate({optional:!0});return t?(await t.getToken()).token:null}_delete(){return this._deleted||(this._deleted=!0,this._requests.forEach(t=>t.cancel()),this._requests.clear()),Promise.resolve()}_makeStorageReference(t){return new S(this,t)}_makeRequest(t,n,s,r,o=!0){if(this._deleted)return new W(ge());{let i=st(t,this._appId,s,r,n,this._firebaseVersion,o,this._isUsingEmulator);return this._requests.add(i),i.getPromise().then(()=>this._requests.delete(i),()=>this._requests.delete(i)),i}}async makeRequestWithTokens(t,n){let[s,r]=await Promise.all([this._getAuthToken(),this._getAppCheckToken()]);return this._makeRequest(t,n,s,r).getPromise()}},fe="@firebase/storage",_e="0.14.6";var Se="storage";function Lt(e,t,n){return e=O(e),It(e,t,n)}function Bt(e){return e=O(e),St(e)}function qt(e){return e=O(e),Pt(e)}function Mt(e,t){return e=O(e),vt(e,t)}function Ft(e=ce(),t){e=O(e);let s=ie(e,Se).getImmediate({identifier:t}),r=ee("storage");return r&&Pe(s,...r),s}function Pe(e,t,n,s={}){Dt(e,t,n,s)}function Ht(e,{instanceIdentifier:t}){let n=e.getProvider("app").getImmediate(),s=e.getProvider("auth-internal"),r=e.getProvider("app-check-internal");return new v(n,s,r,t,ue)}function $t(){oe(new re(Se,Ht,"PUBLIC").setMultipleInstances(!0)),z(fe,_e,""),z(fe,_e,"esm2020")}$t();export{Pe as connectStorageEmulator,qt as deleteObject,Bt as getDownloadURL,Ft as getStorage,Mt as ref,Lt as uploadBytes};
/*! Bundled license information:

@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2022 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/storage/dist/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
*/
