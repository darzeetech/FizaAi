"use strict";(self.webpackChunktrishul=self.webpackChunktrishul||[]).push([[270,465],{6465:(e,t,i)=>{i.r(t),i.d(t,{default:()=>u});var r=i(2791),a=i(2854),s=i.n(a),n=i(2530),l=i.n(n),o=i(1865),d=i(1081),c=i(184);const u=e=>{const{required:t=!1,maxUpload:i=1,multiple:a=!0,fileTypeRequired:n=!0,value:u,onChange:p,updateInfoInParent:m,...x}=e,[v,h]=(0,r.useState)(""),[g,f]=(0,r.useState)(!1),_=s()(m);(0,r.useEffect)((()=>{"function"===typeof m&&m({isLoading:g})}),[g]);return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(d.Ur,{required:t,multiple:a,maxUpload:i,value:u,errorMessage:v,onUpload:async e=>{var r;const d=s()(e.target.files)?[]:Array.from({length:null!==(r=e.target.files.length)&&void 0!==r?r:0},((e,t)=>t));let c=[];if(!s()(e.target.files)){const t=new FormData;d.forEach((async i=>{var r,a;const s=null!==(r=null===(a=e.target.files)||void 0===a?void 0:a[i])&&void 0!==r?r:"";t.append("file",s)})),n&&t.append("file_type","3"),e.target.value="",f(!0);const r=await o.h.postRequest("storage/upload_multiple_files",t,!0),{status:s,data:m}=r;s&&!l()(p)&&(c=m.response,a?p(l()(u)?c.slice(0,i):Array.isArray(u)?[...u,...c].slice(0,i):[u,...c].slice(0,i)):Array.isArray(u)||p(c.length>0?c[0]:{})),f(!1)}t&&(0===(null===u||void 0===u?void 0:u.length)?h("This field is required"):h(""))},handleDeleteImage:e=>{let t=a?[]:{};var i;a&&Array.isArray(u)&&(t=null!==(i=null===u||void 0===u?void 0:u.filter((t=>t.reference_id!==e)))&&void 0!==i?i:[]);l()(p)||p(t)},...x}),_&&(0,c.jsx)(d.aN,{showLoader:g})]})}},8693:(e,t,i)=>{i.r(t),i.d(t,{default:()=>yt});var r=i(2791),a=i(9434),s=i(7689),n=i(2530),l=i.n(n),o=i(6364),d=i.n(o),c=i(2854),u=i.n(c),p=i(5308),m=i(1081),x=i(1865),v=i(6360),h=i(8573),g=i.n(h),f=i(3352),_=i(2163);i(4719);const y={expression:"^\\d+$",message:"Please enter valid number"},b={expression:"^[0-9]{10}$",message:"Please enter 10 digit number"},j={expression:"^\\d+(\\.\\d+)?$",message:"Please enter valid number"};var A=i(184);const w=e=>{const{required:t=!1,maxUpload:i=1,multiple:a=!1,value:s,onChange:n,...o}=e,[d,c]=(0,r.useState)(""),[p,v]=(0,r.useState)(!1);return(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)(m.kC,{required:t,multiple:a,maxUpload:i,value:s,errorMessage:d,onUpload:async e=>{let r=[];if(!u()(e)){const t=new FormData;t.append("file_type","2"),t.append("file",e),v(!0);const o=await x.h.postRequest("storage/upload_multiple_files",t,!0),{status:d,data:c}=o;d&&"function"===typeof n&&(r=c.response,a?n(l()(s)?r.slice(0,i):Array.isArray(s)?[...s,...r].slice(0,i):[s,...r].slice(0,i)):Array.isArray(s)||n(r.length>0?r[0]:{})),v(!1)}t&&Array.isArray(s)&&(0===(null===s||void 0===s?void 0:s.length)?c("This field is required"):c(""))},handleDeleteAudio:e=>{let t=a?[]:{};var i;a&&Array.isArray(s)&&(t=null!==(i=null===s||void 0===s?void 0:s.filter((t=>t.reference_id!==e)))&&void 0!==i?i:[]);"function"===typeof n&&n(t)},...o}),(0,A.jsx)(m.aN,{showLoader:p})]})};var C=i(6465);const k=e=>{const{errorMsg:t="",onChange:i}=e,[a,s]=(0,r.useState)("");(0,r.useEffect)((()=>{s(t)}),[t]);return(0,A.jsx)(m.XZ,{...e,errorMessage:a,onChange:e=>{l()(i)||i(e.target.checked)}})},S=e=>{const{errorMsg:t="",multiple:i=!1,value:a,onChange:s}=e,[n,l]=(0,r.useState)("");(0,r.useEffect)((()=>{l(t)}),[t]);return(0,A.jsx)(m.Ih,{...e,errorMessage:n,onChange:e=>{var t;const r=null!==(t=null===a||void 0===a?void 0:a.includes(e.value))&&void 0!==t&&t;if(i){var n;const t=null!==(n=null===a||void 0===a?void 0:a.filter((t=>t!==e.value)))&&void 0!==n?n:[];s(r?t:[...t,e.value])}else s(r?[]:[e.value])}})},N=e=>{const{errorMsg:t="",onChange:i}=e,[a,s]=(0,r.useState)("");(0,r.useEffect)((()=>{s(t)}),[t]);return(0,A.jsx)(m.AT,{...e,errorMessage:a,onChange:e=>{l()(i)||i(e)}})},I=e=>{const{label:t="",required:i=!1,options:a=[],errorMsg:s="",onChange:n,...l}=e,[o,d]=(0,r.useState)(s);(0,r.useEffect)((()=>{d(s)}),[s]);return(0,A.jsx)(m.Lt,{label:t,required:i,errorMessage:o,options:a,onChange:e=>{n(e)},...l})};var P=i(8462);const E=P.ZP.div`
  display: flex;
  flex-direction: column;
  justify-content: start;
  align-items: start;
  gap: 12px;
`,q=P.ZP.div`
  ${e=>{let{width:t}=e;return!l()(t)&&""!==t&&`width:${t}`}};
  ${e=>{let{height:t}=e;return!l()(t)&&""!==t&&`height:${t}`}};
  ${e=>{let{styles:t}=e;return!l()(t)&&t}};
`,O=e=>{let{field:t,onChange:i}=e;const r=(e=>{let{field:t,onChange:i}=e;const{type:r}=t;switch(r){case"radio":return(0,A.jsx)(S,{...t,options:null===t||void 0===t?void 0:t.options,onChange:i});case"counter":return(0,A.jsx)(N,{...t,onChange:i});default:return null}})({field:t,onChange:i});return u()(r)?null:(0,A.jsx)(q,{children:r})},M=e=>{let{formFields:t,onChange:i}=e;return(0,A.jsx)(E,{children:t.map(((e,t)=>(0,A.jsx)(O,{field:e,onChange:t=>i(t,e.id)},t)))})},B=e=>{const{label:t="",required:i=!1,regex:a,errorMsg:s="",onChange:n}=e,[o,c]=(0,r.useState)(s);(0,r.useEffect)((()=>{c(s)}),[s]);return(0,A.jsx)(m.II,{...e,label:t,errorMessage:o,onChange:e=>{const t=e.target.value;let r="";if(i&&0===t.length?(c("This field is required"),r="This field is required"):(c(""),r=""),!l()(a)&&!d()(t)){const{valid:e,message:i}=(0,p.EM)(t,a);e?(c(""),r=""):(c(i),r=i)}l()(n)||n(t,r)}})},W=e=>{const{label:t="",errorMsg:i="",required:a=!1,onChange:s}=e,[n,l]=(0,r.useState)(i);(0,r.useEffect)((()=>{l(i)}),[i]);return(0,A.jsx)(m.Y8,{...e,label:t,errorMessage:n,onChange:(e,t)=>{"function"===typeof s&&s(t.value),a&&(u()(t.value)||d()(t.value))?l("This field is required"):l("")}})},R=e=>{const{required:t=!1,valueFormat:i="epoch",errorMsg:a="",onChange:s}=e,[n,l]=(0,r.useState)("");(0,r.useEffect)((()=>{l(a)}),[a]);return(0,A.jsx)(m.HM,{...e,errorMessage:n,onChange:e=>{s((e=>{switch(i){case"isoString":return e.toISOString();case"utcString":return e.toUTCString();default:return new Date(e).getTime()}})(e)),t&&(u()(e)?l("This field is required"):l(""))}})},D={age:{regex:y},country_code:{},phone_number:{regex:b},name:{isRequired:{required:!0,errMsg:"This field is required"}},gender:{isRequired:{required:!0,errMsg:"This field is required"}},customer_image_urls:{},boutique_id:{isRequired:{required:!0,errMsg:"This field is required"}}},z={age:"",phone_number:"",country_code:"",name:"",boutique_id:"",gender:"",customer_image_urls:""},L=[{label:"Male",value:"male"},{label:"Female",value:"female"}],F=P.ZP.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: start;
  gap: 32px;
  padding: 32px 0px;
`,Z=P.ZP.div`
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: start;
  gap: 24px;
`,U=P.ZP.div`
  width: 50%;
`,V=P.ZP.div`
  .label {
    margin-bottom: 10px;
  }
  .input-field {
    display: flex;
    gap: 12px;
  }
`,T=e=>{var t,i,r,a,s,n,l,o;let{data:c,errorData:x,setErrorData:v,handleChange:h,setIsloading:g}=e;return(0,A.jsxs)(F,{children:[(0,A.jsxs)(Z,{children:[(0,A.jsx)(B,{label:"Name",placeholder:"Enter Full Name",type:"text",required:!0,value:null!==(t=null===c||void 0===c?void 0:c.name)&&void 0!==t?t:"",errorMsg:null!==(i=null===x||void 0===x?void 0:x.name)&&void 0!==i?i:"",onChange:e=>h([{value:e,key:"name"}])}),(0,A.jsx)(B,{label:"Age",placeholder:"Enter Age",type:"text",required:!1,value:null!==(r=null===c||void 0===c?void 0:c.age)&&void 0!==r?r:"",errorMsg:null!==(a=null===x||void 0===x?void 0:x.age)&&void 0!==a?a:"",regex:y,onChange:e=>h([{value:e,key:"age"}])})]}),(0,A.jsxs)(V,{children:[(0,A.jsx)(m.xv,{className:"label",fontWeight:500,children:"Phone Number"}),(0,A.jsx)(_.ZP,{international:!0,defaultCountry:"IN",value:(null!==(s=null===c||void 0===c?void 0:c.country_code)&&void 0!==s?s:"")+(null!==(n=null===c||void 0===c?void 0:c.phone_number)&&void 0!==n?n:""),onChange:e=>{if(!u()(e)){const t=(0,_.SR)(e);if(!u()(t)){const e="+"+t.countryCallingCode,i=t.number.substring(e.length);h([{key:"country_code",value:e},{key:"phone_number",value:i}]);const{valid:r,message:a}=(0,p.EM)(i,b);u()(x)?v({...z,phone_number:r?"":a}):v({...x,phone_number:r?"":a})}}},className:"phone-input"}),!u()(null===x||void 0===x?void 0:x.phone_number)&&!d()(null===x||void 0===x?void 0:x.phone_number)&&(0,A.jsx)(m.xv,{color:"red",size:"small",children:null===x||void 0===x?void 0:x.phone_number})]}),(0,A.jsx)(U,{children:(0,A.jsx)(W,{label:"Gender",type:"radio",required:!0,value:null!==(l=null===c||void 0===c?void 0:c.gender)&&void 0!==l?l:"",errorMsg:null!==(o=null===x||void 0===x?void 0:x.gender)&&void 0!==o?o:"",options:L,onChange:e=>h([{value:e,key:"gender"}])})}),(0,A.jsx)(C.default,{label:"Photo",placeholder:"Upload Photo",type:"file",required:!1,multiple:!1,maxUpload:1,fileTypeRequired:!1,value:null===c||void 0===c?void 0:c.customer_image_urls,onChange:e=>h([{value:e,key:"customer_image_urls"}]),updateInfoInParent:e=>{"isLoading"in e&&g(e.isLoading)}})]})},H=P.ZP.div`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 245px;
  height: 60px;
  background-color: var(--color-white);
  border-bottom: 1px solid rgba(50, 52, 58, 0.1);
  cursor: pointer;

  .profile-pic {
    width: 40px;
    height: 40px;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 50%;
    background: rgba(77, 122, 255, 0.2);
  }

  .content {
    flex: 1;
  }
`,Q=e=>{const{data:t,onClick:i}=e,{customer_name:r,phone_number:a,profile_pic_link:s,country_code:n}=t;return(0,A.jsxs)(H,{onClick:()=>i(t),children:[(0,A.jsx)(A.Fragment,{children:d()(s)?(0,A.jsx)("div",{className:"profile-pic",children:(0,p.Q_)(r).toUpperCase()}):(0,A.jsx)("img",{className:"profile-pic",src:s,alt:"profile-pic"})}),(0,A.jsxs)("div",{className:"content",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:700,children:r}),(0,A.jsxs)(m.xv,{size:"small",fontWeight:600,children:[n,a]})]}),(0,A.jsx)(f.XC,{})]})},X=P.ZP.div`
  height: inherit;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background-color: var(--color-lavender);
`,G=P.ZP.div`
  width: 100%;
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: var(--color-white);
  padding: 20px;
`,Y=P.ZP.div`
  flex: 1;
  width: inherit;
  display: flex;
  flex-direction: column;
  background-color: var(--color-white);
  padding: 20px;
  overflow-y: auto;
`,K=P.ZP.div`
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 24px;
`;var J=i(2202);const $={currentPage:1,pageCount:1},ee=()=>{const e=(0,s.TH)(),t=(0,s.s0)(),i=(0,a.I0)(),n=(0,r.useRef)(null),[o,d]=(0,r.useState)([]),[c,h]=(0,r.useState)(!1),[_,y]=(0,r.useState)($),[b,j]=(0,r.useState)({}),[w,C]=(0,r.useState)(0),[k,S]=(0,r.useState)(),[N,I]=(0,r.useState)(),[P,E]=(0,r.useState)("");(0,r.useEffect)((()=>{j((0,p.lq)(e.search))}),[e.search]),(0,r.useEffect)((()=>{"pageNo"in b&&y((e=>({...e,currentPage:parseInt(b.pageNo)||1})))}),[JSON.stringify(b)]),(0,r.useEffect)((()=>{O()}),[_.currentPage]);const q=async function(e){let t=arguments.length>1&&void 0!==arguments[1]?arguments[1]:_,i=arguments.length>2&&void 0!==arguments[2]?arguments[2]:20;const r=(0,p.Fz)("boutique_id");if(u()(r))(0,m.Vy)("info","Boutique Not Exist","boutique-not-exists");else{h(!0);try{let a;const s=t.currentPage;if(e&&e.length>0){if(a=await x.h.postRequest("search",{boutique_id:r,target_entity:"customer",search_key:e}),a.status){const e=a.data.customer_details||[];d(e),C(e.length),y({currentPage:1,pageCount:M(e.length,20)})}}else if(a=await x.h.getRequest(`customers/?boutique_id=${r}&sort=asc&page_count=${s}&count=${i}`),a.status){const e=u()(a.data.boutique_customer_details)?[]:a.data.boutique_customer_details,t=a.data.count||a.data.total_records_count||0;d(e),C(t),y((e=>({...e,pageCount:M(t,20)})))}}catch(a){a instanceof Error&&(0,m.Vy)("error",a.message,"error-cutomer-list"),d([]),C(0)}h(!1)}},O=(0,r.useCallback)(g()((function(){q(...arguments)}),500),[_]),M=(e,t)=>0===e?1:Math.ceil(e/t),B=i=>{if(i!==_.currentPage&&i>0&&i<=_.pageCount){const r=(0,p.F5)({...b,pageNo:i});e.pathname.includes("select-customer")?t(`/select-customer?${r}`):e.pathname.includes("customers")&&t(`/customers?${r}`)}},W=r=>{e.pathname.includes("select-customer")&&(i((0,v.gg)({data:r})),t("/select-outfit")),e.pathname.includes("customers")&&(i((0,v.gg)({data:r})),t("/selectcustomer"))},R=()=>{S(void 0),I(void 0)};return(0,A.jsxs)(X,{children:[(0,A.jsxs)(G,{children:[(0,A.jsxs)("div",{className:"relative w-[35%]",children:[(0,A.jsx)("div",{className:"absolute inset-y-0 left-3 flex items-center pointer-events-none",children:(0,A.jsx)(J.U41,{className:"h-4 w-4 text-gray-500"})}),(0,A.jsx)("input",{type:"text",value:P,onChange:e=>{const t=e.target.value;E(t),t.length>0?O(t,$):0===t.length&&O(void 0,_)},placeholder:"Search by name or number",className:"w-full py-2 pl-10 pr-4 bg-gray-50 font-inter font-[500] rounded-lg text-sm outline-none focus:ring-2 focus:ring-gray-200 border-none placeholder:text-gray-500"})]}),(0,A.jsx)(m.zx,{size:"small",leadingIcon:(0,A.jsx)(f.pO,{}),onClick:()=>t("/addcustomer"),children:"Add Customer"})]}),(0,A.jsxs)(Y,{children:[(0,A.jsxs)(m.xv,{fontWeight:500,children:["Select Customer (",P?o.length:w,")"]}),(0,A.jsx)(K,{children:o.map((e=>(0,A.jsx)(Q,{data:e,onClick:W},e.customer_id)))})]}),_.pageCount>1&&(0,A.jsxs)("div",{className:"pagination-container",style:{marginTop:"1px",marginBottom:"5px",display:"flex",justifyContent:"center",alignItems:"center",gap:"10px"},children:[(0,A.jsxs)("div",{className:"pagination-info hidden",style:{marginRight:"20px",fontSize:"14px",color:"#666"},children:["Showing ",20*(_.currentPage-1)+1," to"," ",Math.min(20*_.currentPage,w)," of ",w," ","customers"]}),(0,A.jsxs)("div",{className:"pagination-controls",style:{display:"flex",alignItems:"center",gap:"4px"},children:[(0,A.jsx)("button",{onClick:()=>B(_.currentPage-1),disabled:1===_.currentPage,className:"pagination-btn",style:{padding:"8px 9px",border:"1px solid #ddd",backgroundColor:1===_.currentPage?"#f5f5f5":"#fff",cursor:1===_.currentPage?"not-allowed":"pointer",borderRadius:"4px",fontSize:"14px"},children:"Previous"}),(()=>{const{currentPage:e,pageCount:t}=_;if(t<=7)return Array.from({length:t},((e,t)=>t+1));const i=Math.floor(3.5);let r=Math.max(1,e-i);const a=Math.min(t,r+7-1);return a-r+1<7&&(r=Math.max(1,a-7+1)),Array.from({length:a-r+1},((e,t)=>r+t))})().map((e=>(0,A.jsx)("button",{onClick:()=>B(e),className:"pagination-btn "+(e===_.currentPage?"active":""),style:{padding:"8px 9px",color:e===_.currentPage?"#007bff":"#000",cursor:"pointer",borderRadius:"4px",fontSize:"14px",minWidth:"40px"},children:e},e))),(0,A.jsx)("button",{onClick:()=>B(_.currentPage+1),disabled:_.currentPage===_.pageCount,className:"pagination-btn",style:{padding:"8px 9px",border:"1px solid #ddd",backgroundColor:_.currentPage===_.pageCount?"#f5f5f5":"#fff",cursor:_.currentPage===_.pageCount?"not-allowed":"pointer",borderRadius:"4px",fontSize:"14px"},children:"Next"})]})]}),(0,A.jsx)(m.u_,{ref:n,title:"Add new customer",onModalClose:()=>{var e;null===(e=n.current)||void 0===e||e.hide(),R()},onModalSuccess:async()=>{const e=(0,p.Fz)("boutique_id"),{isValid:t,errorData:i}=(0,p.ks)(D,{...k,boutique_id:e});if(t||I(i),!l()(k)&&!u()(e)&&t){var r;const{customer_image_urls:t,...i}=k,l={...i,age:+i.age,phone_number:+i.phone_number,customer_image_reference_id:null!==(r=null===t||void 0===t?void 0:t.reference_id)&&void 0!==r?r:"",boutique_id:e};try{h(!0);const e=await x.h.postRequest("customers/",l),{status:t}=e;var a;if(t)R(),null===(a=n.current)||void 0===a||a.hide(),q(void 0,_)}catch(s){s instanceof Error&&(0,m.Vy)("error",s.message,"create-customer-error")}h(!1)}},saveButtonText:"Save & Continue",children:(0,A.jsx)(T,{data:k,errorData:N,setErrorData:I,handleChange:e=>{let t=structuredClone(k);e.forEach((e=>{const{value:i,key:r}=e;t=(0,p.jc)(t,r,i)})),S(t)},setIsloading:h})}),(0,A.jsx)(m.aN,{showLoader:c})]})},te=()=>{const e=(0,a.I0)(),{createOrderReducer:t}=(0,a.v9)((e=>e)),{customer_details:i}=t;return(0,r.useEffect)((()=>{e((0,v.yA)({data:{}})),e((0,v.q5)({data:{order_items:[]}}))}),[]),(0,r.useEffect)((()=>{if(!l()(i)){const t=(0,p.Fz)("boutique_id");e((0,v.q5)({data:{boutique_id:t,customer_id:i.customer_id}}))}}),[i]),(0,A.jsx)(ee,{})},ie=P.ZP.div`
  width: 180px;
  height: 150px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
  border-radius: 8px;
  background: var(--color-white);
  box-shadow: 0px 2px 14px 0px rgba(193, 199, 216, 0.6);
  cursor: pointer;

  ${e=>{let{isSelected:t=!1}=e;return t&&P.iv`
      border: 1px solid var(--color-primary);
    `}}

  .outfit-selection-checkbox {
    position: absolute;
    left: 8px;
    top: 8px;
  }

  img {
    width: 60px;
    height: 60px;
  }
`,re=e=>{const{data:t,handleOutfitSelection:i,isSelected:r}=e,{outfit_link:a,outfit_details_title:s,outfit_name:n}=t;return(0,A.jsxs)(ie,{isSelected:r,onClick:()=>{i(!r,t)},children:[(0,A.jsx)(k,{value:r,className:"outfit-selection-checkbox"}),(0,A.jsx)("img",{src:a,alt:n,loading:"lazy"}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,children:s})]})},ae=P.ZP.div`
  height: inherit;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background-color: var(--color-lavender);
`,se=P.ZP.div`
  height: 60px;
  display: flex;
  justify-content: right;
  align-items: center;
  background-color: var(--color-white);
  padding: 20px;
`,ne=P.ZP.div`
  display: none;
  align-items: center;
  gap: 8px;

  .profile-pic {
    width: 40px;
    height: 40px;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 50%;
    background: rgba(77, 122, 255, 0.2);
  }
`,le=P.ZP.div`
  display: flex;
  gap: 12px;
`,oe=P.ZP.div`
  flex: 1;
  width: inherit;
  display: flex;
  flex-direction: column;
  background-color: var(--color-white);
  padding: 20px;
  overflow-y: auto;
`,de=P.ZP.div`
  display: flex;
  flex-wrap: wrap;
  gap: 40px;
  margin-top: 20px;
`,ce=()=>{const e=(0,a.I0)(),t=(0,s.s0)(),{createOrderReducer:i}=(0,a.v9)((e=>e)),{order_details:n,customer_details:l,outfit_list:o,selected_outfits:c}=i,{customer_name:u="",phone_number:h="",profile_pic_link:g="",gender:f=""}=l,[_,y]=(0,r.useState)(!1);(0,r.useEffect)((()=>{b()}),[]);const b=async()=>{try{y(!0);const t=await x.h.getRequest(`outfit/?gender=${f}`),{status:i,data:r}=t;i&&e((0,v.ys)({data:r}))}catch(t){t instanceof Error&&(0,m.Vy)("error",t.message,"get-all-outfits-error")}y(!1)},j=(t,i)=>{if(t)e((0,v.yA)({data:{...c,[i.outfit_index]:i}}));else{const t=structuredClone(c);delete t[i.outfit_index],e((0,v.yA)({data:t}))}};return(0,A.jsxs)(ae,{children:[(0,A.jsxs)(se,{children:[(0,A.jsxs)(ne,{children:[(0,A.jsx)(A.Fragment,{children:d()(g)?(0,A.jsx)("div",{className:"profile-pic",children:(0,p.Q_)(u).toUpperCase()}):(0,A.jsx)("img",{className:"profile-pic",src:g,alt:"profile-pic"})}),(0,A.jsxs)("div",{children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:700,children:u}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,children:h})]})]}),(0,A.jsxs)(le,{children:[(0,A.jsx)(m.zx,{appearance:"outlined",bgColor:"black",onClick:()=>{e((0,v.eS)()),t(-1)},children:"Cancel"}),(0,A.jsx)(m.zx,{disabled:d()(c),onClick:()=>{const i=Object.keys(c).map((e=>({outfit_type:parseInt(e),outfit_alias:`${c[e].outfit_details_title}`,order_type:"stitching"})));e((0,v.q5)({data:{...n,order_items:i}})),(location.pathname.includes("select-outfit")||location.pathname.includes("selectcustomer"))&&t("/orders?formType=create")},children:"Next"})]})]}),(0,A.jsxs)(oe,{children:[(0,A.jsx)(m.xv,{fontWeight:500,children:"Select Outfit Type :"}),(0,A.jsx)(de,{children:o.map((e=>(0,A.jsx)(re,{data:e,isSelected:e.outfit_index in c,handleOutfitSelection:j},e.outfit_name)))})]}),(0,A.jsx)(m.aN,{showLoader:_})]})};var ue=i(8242);const pe=P.ZP.div`
  min-height: 80px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
  padding: 20px;
  background-color: var(--color-white);
  border-bottom: 1px solid rgba(50, 52, 58, 0.1);
`,me=P.ZP.div`
  display: flex;
  align-items: center;
  gap: 4px;
`,xe=P.ZP.div`
  position: relative;
  width: 250px;
  height: 280px;

  .outfit-list-item {
    cursor: pointer;
    padding: 4px 0px 4px 12px;

    &:hover {
      background-color: var(--color-primary);
      color: var(--color-white);
    }
  }
`,ve=P.ZP.div`
  height: 40px;
  border-bottom: 1px solid var(--color-nightRider);
  padding: 4px 8px;
  display: flex;
  align-items: center;
  margin: 12px;
`,he=P.ZP.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 40px;
  cursor: pointer;
  position: relative;
  border: ${e=>{let{isSelected:t=!1}=e;return t?"1px solid #3F3F70":"1px solid rgba(189, 190, 194, 0.4)"}};

  background-color: ${e=>{let{isSelected:t=!1}=e;return t?"rgba(77, 122, 255, 0.10)":"var(--color-white)"}};

  img {
    width: 24px;
    height: 24px;
  }

  .cross-icon {
    position: absolute;
    top: -15px;
    right: 0px;
    width: 24px;
    height: 24px;
    display: flex;
    justify-content: center;
    align-items: center;
    background: var(--color-white);
    border: 1px solid var(--color-black);
    border-radius: 4px;
    cursor: pointer;
  }
`,ge=e=>{let{order_details:t,selected_outfits:i,outfit_list:a,selectedOutfitChipIndex:n,handleAddNewOutfit:l,updateOutfitChipIndex:o,deleteModalRef:c,setOutfitToDeleteIndex:p}=e;const x=(0,r.useRef)(null),v=(0,s.TH)(),h=new URLSearchParams(v.search).get("formType"),{order_items:g}=t,_=(0,A.jsxs)(me,{children:[(0,A.jsx)(f.pO,{color:"var(--color-primary)"}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,color:"var(--color-primary)",children:"Add Outfit"})]});return(0,A.jsxs)(pe,{id:"add-outfit-container",children:[(0,A.jsx)(m.xv,{fontWeight:500,children:"Add Outfit Details:"}),"edit"!==h&&(0,A.jsx)(m.J2,{ref:x,laucher:_,children:(0,A.jsxs)(xe,{children:[(0,A.jsx)(ve,{children:(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:"Select Outfits"})}),(0,A.jsx)("div",{children:a.map((e=>(0,A.jsx)("div",{onClick:()=>(e=>{var t;l(e),null===(t=x.current)||void 0===t||t.hide()})(e.outfit_index),children:(0,A.jsx)(m.xv,{color:"black",fontWeight:500,className:"outfit-list-item",children:e.outfit_details_title})},e.outfit_index)))})]})}),g.map(((e,t)=>{var r,a;const s=u()(i)||d()(i)?null:i[e.outfit_type];return u()(s)?null:(0,A.jsxs)(he,{isSelected:t===n,onClick:()=>o(t),children:[(0,A.jsx)("img",{src:null!==(r=null===s||void 0===s?void 0:s.outfit_link)&&void 0!==r?r:"",alt:s.outfit_name}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,color:"black",children:null!==(a=e.outfit_alias)&&void 0!==a?a:s.outfit_details_title}),(0,A.jsx)("div",{className:"cross-icon",onClick:e=>{var i;e.stopPropagation(),p(t),null===(i=c.current)||void 0===i||i.show()},children:(0,A.jsx)(f.aM,{})})]},t)}))]})},fe=P.ZP.div`
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: var(--color-white);
  padding: 20px;
  z-index: 100;
`,_e=P.ZP.div`
  display: flex;
  align-items: center;
  gap: 8px;

  .profile-pic {
    width: 40px;
    height: 40px;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 50%;
    background: rgba(77, 122, 255, 0.2);
  }
`,ye=P.ZP.div`
  display: flex;
  gap: 12px;
`,be=e=>{let{customer_details:t,order_items:i,isItemUpdate:a=!1,handleSaveOrder:s,handleUpdateItem:n,handleContinueClick:l,handleBackClick:o,isValidDetails:c=!1,showOrderSummary:x=!1}=e;const[v,h]=(0,r.useState)(!0),{customer_name:g="",phone_number:_="",profile_pic_link:y=""}=t;return(0,r.useEffect)((()=>{let e=c;i.forEach((t=>{var i;if(u()(t.delivery_date)||d()(t.delivery_date))return void(e=!1);if(null===(i=t.price_breakup)||void 0===i||!i.length)return void(e=!1);const r=t.price_breakup.find((e=>"Stitching Cost"===e.component));if(null===r||void 0===r||!r.value)return void(e=!1);t.price_breakup.filter((e=>"Stitching Cost"!==e.component)).every((e=>e.component&&!d()(e.component)&&e.value&&!d()(e.value.toString())))||(e=!1)})),h(!e)}),[i,c]),(0,A.jsxs)(fe,{children:[x?(0,A.jsx)(m.a1,{onClick:o,children:(0,A.jsx)(f.wy,{})}):(0,A.jsxs)(_e,{children:[(0,A.jsx)(A.Fragment,{children:d()(y)?(0,A.jsx)("div",{className:"profile-pic",children:(0,p.Q_)(g).toUpperCase()}):(0,A.jsx)("img",{className:"profile-pic",src:y,alt:"profile-pic"})}),(0,A.jsxs)("div",{children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:700,children:g}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,children:_})]})]}),(0,A.jsxs)(ye,{children:[!a&&(0,A.jsx)(m.zx,{appearance:"outlined",bgColor:"var(--color-nightRider)",disabled:!c,onClick:s,children:"Save as draft"}),!a&&(0,A.jsx)(m.zx,{trailingIcon:(0,A.jsx)(f.AD,{}),disabled:v,onClick:l,children:"Save And Continue"}),a&&(0,A.jsx)(m.zx,{disabled:v,onClick:()=>n(),children:"Save"})]})]})};var je=i(789);const Ae=P.ZP.div`
  flex: 0.4;
  padding: 20px 60px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;

  .counter-container {
    width: 50%;
    max-width: 250px;
    min-width: 150px;
  }
`,we=P.ZP.div`
  display: flex;
  align-items: flex-start;
  justify-content: start;
  gap: 16px;
`,Ce=P.ZP.div`
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
`,ke=P.ZP.div`
  display: flex;
  flex-direction: column;
  background-color: var(--color-solitude);
  border-radius: 4px;
  padding: 0px 4px;

  .header {
    padding: 12px 20px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }

  .price-breakup-container {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 20px;
  }

  .price-breakup {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .total-price {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 20px;
  }
`,Se=e=>{var t,i,a,s,n,l,o,d;let{selectedOutfitChipIndex:c,order_items:p,handleChange:x,setIsValidDetails:v}=e;const h=null!==(t=null===p||void 0===p||null===(i=p.price_breakup)||void 0===i?void 0:i.filter((e=>"Stitching Cost"===e.component)))&&void 0!==t?t:[],g=null!==(a=null===p||void 0===p||null===(s=p.price_breakup)||void 0===s?void 0:s.filter((e=>"Stitching Cost"!==e.component)))&&void 0!==a?a:[],_=null!==(n=null===p||void 0===p||null===(l=p.price_breakup)||void 0===l||null===(o=l.filter((e=>!e.is_deleted)))||void 0===o?void 0:o.reduce(((e,t)=>{var i;return e+t.component_quantity*(null!==(i=null===t||void 0===t?void 0:t.value)&&void 0!==i?i:0)}),0))&&void 0!==n?n:0;(0,r.useEffect)((()=>{if(0===h.length){x([{component:"Stitching Cost",value:null,component_quantity:1},...g],"price_breakup")}}),[c]);const y=(e,t,i)=>{const r=h.length>0?{...h[0],[t]:"number"===typeof e||""!==e&&"0"!==e?e:null}:{component:"Stitching Cost",value:0,component_quantity:0,[t]:e};x([r,...g],"price_breakup"),v(u()(i)||""==i)},b=(e,t,i,r)=>{const a=g.map(((r,a)=>a===i?{...r,[t]:"component"===t||""!==e&&"0"!==e?e:null}:r));x([...h,...a],"price_breakup"),v(u()(r)||""==r)};return(0,A.jsxs)(Ae,{id:"outfit-price-info",children:[(0,A.jsx)("div",{className:"counter-container",children:(0,A.jsx)(m.AT,{label:"Quantity",min_value:0,value:h.length>0?h[0].component_quantity:0,onChange:e=>y(e,"component_quantity")})}),(0,A.jsx)(B,{label:"Stitching Price",placeholder:"0",type:"text",required:!0,regex:j,value:h.length>0&&null!==(d=h[0].value)&&void 0!==d?d:"",leadingIcon:(0,A.jsx)(m.xv,{fontWeight:700,children:"\u20b9"}),onChange:(e,t)=>y(e,"value",t)}),g.map(((e,t)=>e.is_deleted?null:(0,A.jsxs)(we,{children:[(0,A.jsx)(B,{placeholder:"Name",type:"text",required:!0,value:g[t].component,onChange:(e,i)=>b(e,"component",t,i)}),(0,A.jsx)(B,{placeholder:"0",type:"text",required:!1,regex:j,value:g[t].value,leadingIcon:(0,A.jsx)(m.xv,{fontWeight:700,children:"\u20b9"}),onChange:(e,i)=>b(e,"value",t,i)}),(0,A.jsx)(m.a1,{onClick:()=>b(!0,"is_deleted",t),children:(0,A.jsx)(f.pJ,{})})]},t))),(0,A.jsxs)(Ce,{onClick:()=>{const e=[...g];e.push({component:"",value:null,component_quantity:1}),x([...h,...e],"price_breakup")},children:[(0,A.jsx)(f.pO,{color:"var(--color-primary)"}),(0,A.jsx)(m.xv,{color:"var(--color-primary)",children:"Add Additional Cost"})]}),(0,A.jsx)(m.c7,{}),(0,A.jsxs)(ke,{children:[(0,A.jsx)("div",{className:"header",children:(0,A.jsx)(m.xv,{color:"black",fontWeight:700,size:"large",children:"Price Breakup"})}),(0,A.jsxs)("div",{className:"price-breakup-container",children:[h.map(((e,t)=>{var i,r;return(0,A.jsxs)("div",{className:"price-breakup",children:[(0,A.jsx)(m.xv,{children:e.component}),(0,A.jsx)(m.xv,{children:`${e.component_quantity} x ${null!==(i=e.value)&&void 0!==i?i:0} = \n                ${je.dp.rupee} ${e.component_quantity*(null!==(r=e.value)&&void 0!==r?r:0)}`})]},t)})),g.filter((e=>""!==e.component&&!e.is_deleted)).map(((e,t)=>{var i;return(0,A.jsxs)("div",{className:"price-breakup",children:[(0,A.jsx)(m.xv,{children:e.component}),(0,A.jsx)(m.xv,{children:`${je.dp.rupee} ${e.component_quantity*(null!==(i=e.value)&&void 0!==i?i:0)}`})]},t)}))]}),(0,A.jsx)(m.c7,{}),(0,A.jsxs)("div",{className:"total-price",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:"Total:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:`${je.dp.rupee} ${_}`})]})]})]})};var Ne=i(5080),Ie=i.n(Ne),Pe=i(6514),Ee=i.n(Pe),qe=i(2426),Oe=i.n(qe);const Me=P.ZP.div`
  display: flex;
  gap: 48px;
`,Be=P.ZP.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`,We=P.ZP.div`
  .input-file {
    width: 0.1px;
    height: 0.1px;
    opacity: 0;
    overflow: hidden;
    position: absolute;
    z-index: 1;
  }
`,Re=P.ZP.div`
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  text-transform: uppercase;
  border: 1px solid var(--color-black);
  background-color: var(--color-white);
  color: var(--color-black);
  font-size: 14px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 8px;
`,De=(P.ZP.div`
  position: relative;
`,P.ZP.div`
  height: 94px;
  width: calc(100% - 62px);
  position: fixed;
  padding: 12px 0px;
  z-index: 1000;
  background-color: var(--color-white);

  .revision-dropdown {
    width: 25vw;
  }
`,P.ZP.div`
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: start;
  gap: 8px;
  padding: 4px 8px;
  background-color: ${e=>{let{$isSelected:t=!1}=e;return t?"var(--color-primary)":"var(--color-white)"}};

  &:hover {
    background-color: ${e=>{let{$isSelected:t=!1}=e;return t?"var(--color-primary)":"var(--color-solitude)"}};
  }

  .revision-img {
    width: 24px;
    height: 24px;
  }

  .revision-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
`),ze=P.ZP.div`
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 16px;
  margin-top: 94px;
`,Le=P.ZP.div`
  margin-top: 70px;
`,Fe=P.ZP.img`
  width: 25vw;
  height: 30vh;
  position: fixed;
`,Ze=P.ZP.div`
  width: calc(100% - 25vw);
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-left: calc(25vw);
  padding-left: 12px;
  padding-bottom: 12px;
`,Ue=P.ZP.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 6px;
  padding: 8px 12px;

  border: ${e=>{let{isFocused:t=!1}=e;return t?"1px solid var(--color-primary)":"1px solid var(--color-ebonyClay)"}};

  .measurement-title {
    flex: 0.5;
  }

  .measurement-input {
    flex: 0.5;
  }
`,Ve=P.ZP.div`
  display: flex;
  justify-content: start;
  align-items: start;
  gap: 16px;
  margin-top: 94px;
`,Te=e=>{let{imageMeasurement:t,selectedOutfitChipIndex:i,setImageMeasurement:r,setSelectedRevision:a,setIsMeasurementUpdated:s,setIsLoading:n}=e;return(0,A.jsxs)(We,{children:[(0,A.jsx)("label",{htmlFor:"measurementPic",children:(0,A.jsx)(Re,{children:"Upload Image"})}),(0,A.jsx)("input",{id:"measurementPic",type:"file",accept:"image/png, image/jpeg, image/jpg",className:"input-file",onInput:async e=>{if(!u()(e.target.files)){var l,o;const d=new FormData,c=null!==(l=null===(o=e.target.files)||void 0===o?void 0:o[0])&&void 0!==l?l:"";d.append("file",c),d.append("file_type","3"),n(!0);const p=await x.h.postRequest("storage/upload_multiple_files",d,!0),{status:m,data:v}=p;m&&(u()(t)?r({[i]:v.response[0]}):r({...t,[i]:v.response[0]}),a(void 0),s(!0)),n(!1)}}})]})},He=e=>{var t;let{imageMeasurement:i,selectedOutfitChipIndex:r,setImageMeasurement:a,setSelectedRevision:s,setIsMeasurementUpdated:n}=e;return l()(i)||l()(i[r])?null:(0,A.jsx)(Ve,{children:(0,A.jsx)(C.default,{label:"Upload Measurement",placeholder:"Upload Measurement",type:"file",required:!1,multiple:!1,maxUpload:1,value:null!==(t=i[r])&&void 0!==t?t:void 0,onChange:e=>{a({...i,[r]:e}),n(!0),s(void 0)}})})},Qe=e=>{let{selectedOutfitChipIndex:t,order_items:i,customMeasurementDetails:s,setCustomMeasurementDetails:n,setIsMeasurementUpdated:o,customMeasurementErrors:c,setCustomMeasurementErrors:p,isModalOpen:v,tabIndex:h,setTabIndex:g,tabNameList:f,selectedRevision:_}=e;const{outfit_type:y}=i,[b,w]=(0,r.useState)(0),[C,k]=(0,r.useState)(!1),[S,N]=(0,r.useState)([]);(0,r.useEffect)((()=>()=>{k(!1),w(0)}),[]),(0,r.useEffect)((()=>{v&&P()}),[v]),(0,r.useEffect)((()=>{if(C&&!u()(s)&&!u()(_)){const e=!u()(_.measurement_value)&&!d()(_.measurement_value),i=s[t].map((t=>({...t,measurement_details_list:t.measurement_details_list.map(((t,i)=>({...t,value:e?_.measurement_value[t.name]:S.length>i?S[i].value:""})))})));n({...s,[t]:i})}}),[C,JSON.stringify(_)]);const{customer_details:I}=(0,a.v9)((e=>e.createOrderReducer)),P=async()=>{const e=await x.h.getRequest(`measurement/?scale=inch&outfit_type=${y}&customer_id=${null===I||void 0===I?void 0:I.customer_id}`),{status:i,data:r}=e;if(i&&r.inner_measurement_details.length>0){n({...s,[t]:r.inner_measurement_details}),N(r.inner_measurement_details);const e=r.inner_measurement_details.map((e=>{var t;return null!==(t=e.measurement_details_list.map((()=>"")))&&void 0!==t?t:[]}));p({...c,[t]:e}),k(!0)}},E=e=>{w(e)};return l()(s)||l()(s[t])?null:(0,A.jsx)(ze,{children:(0,A.jsx)(m.mQ,{defaultIndex:h,isSticky:!0,width:"calc(100% - 64px)",tabNameList:f,onTabChange:e=>{E(0),g(e)},children:s[t].map(((e,i)=>{var r;return(0,A.jsxs)(Le,{children:[e.measurement_details_list.length>0&&(0,A.jsx)(Fe,{src:null===(r=e.measurement_details_list[b])||void 0===r?void 0:r.image_link,alt:"measurement_image"}),(0,A.jsx)(Ze,{children:e.measurement_details_list.map(((e,r)=>{var a,d;return(0,A.jsxs)(Ue,{className:"list-item",isFocused:b===r,onFocus:()=>E(r),children:[(0,A.jsx)("div",{className:"measurement-title",children:(0,A.jsxs)(m.xv,{children:[`${r+1}. `," ",e.title]})}),(0,A.jsx)("div",{className:"measurement-input",children:(0,A.jsx)(B,{type:"text",required:!1,value:null!==(a=e.value)&&void 0!==a?a:"",regex:j,errorMsg:null!==(d=c[t][i][r])&&void 0!==d?d:"",onChange:e=>((e,i,r)=>{if(!l()(s)&&!l()(s[t])){const a=s[t][r].measurement_details_list.map(((t,r)=>r===i?{...t,value:e}:t)),l=s[t].map(((e,t)=>t===r?{...e,measurement_details_list:a}:e));n({...s,[t]:l}),o(!0)}})(e,r,i)})})]},e.index)}))}),0===e.measurement_details_list.length&&(0,A.jsx)(m.xv,{children:"No Measurement Details"})]},i)}))})})},Xe=e=>{let{isOpen:t,onConfirm:i,onCancel:r,title:a,message:s,subtitle:n,confirmText:l="YES",cancelText:o="NO"}=e;return t?(0,A.jsx)("div",{className:"fixed inset-0 flex items-center justify-center bg-black/50 z-[50000]",children:(0,A.jsxs)("div",{className:"bg-white rounded-lg shadow-lg w-full max-w-md overflow-hidden",children:[(0,A.jsxs)("div",{className:"relative p-6 text-center",children:[(0,A.jsx)("h2",{className:"text-xl font-semibold mb-4",children:a}),(0,A.jsx)("p",{className:"mb-2",children:s}),n&&(0,A.jsx)("p",{className:"text-sm text-gray-600 mb-4",children:n})]}),(0,A.jsxs)("div",{className:"flex border-t border-gray-200",children:[(0,A.jsx)("button",{onClick:r,className:"flex-1 py-3 text-blue-600 font-medium border-r border-gray-200 hover:bg-gray-50",children:o}),(0,A.jsx)("button",{onClick:i,className:"flex-1 py-3 text-blue-600 font-medium hover:bg-gray-50",children:l})]})]})}):null};var Ge=i(1909);const Ye=e=>{let{isOpen:t,onClose:i,data:a,title:s="Men's Suit"}=e;const[n,l]=(0,r.useState)([]),[o,d]=(0,r.useState)("");return(0,r.useEffect)((()=>{a&&a.imported_measurement_params&&a.imported_measurement_params.length>0&&(l(a.imported_measurement_params),d((e=>new Date(e).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"}))(a.imported_measurement_params[0].created_at)))}),[a]),t?(0,A.jsx)("div",{className:"fixed w-full inset-0 bg-white z-[8000] overflow-auto rounded-md",children:(0,A.jsxs)("div",{className:"w-full px-[1.5rem] mx-auto",children:[(0,A.jsxs)("header",{onClick:i,className:"p-5 flex items-center cursor-pointer",children:[(0,A.jsx)("button",{className:"flex items-center text-gray-800","aria-label":"Back",children:(0,A.jsx)(Ge.RL9,{className:"size-8 font-bold "})}),(0,A.jsx)("h1",{className:"text-[1.4rem] text-[#323232] font-medium ml-2",children:s})]}),(0,A.jsxs)("div",{className:"px-6 pb-6",children:[(0,A.jsx)("h2",{className:"text-[1.2rem] text-[#323232] font-medium  mb-6",children:"Measurements copied from"}),(0,A.jsxs)("div",{className:"border rounded-xl p-6",children:[(0,A.jsxs)("h3",{className:"text-[1.1rem] font-medium mb-6",children:[s," ",(0,A.jsxs)("span",{className:"text-gray-500 italic size-6",children:["(",o,")"]})]}),(0,A.jsx)("div",{className:"space-y-5",children:n.map(((e,t)=>{return(0,A.jsxs)("div",{className:"flex justify-between items-center",children:[(0,A.jsx)("span",{className:"text-[.95rem] text-gray-700 font-semibold",children:(i=e.key,"neck"===i?"Neck6":i.split("_").map((e=>e.charAt(0).toUpperCase()+e.slice(1))).join(" "))}),(0,A.jsx)("span",{className:"text-[1rem] font-medium",children:e.value.toFixed(1)})]},t);var i}))})]})]})]})}):null},Ke=e=>{let{customer_id:t,selectedOutfitChipIndex:i,order_items:s,handleChange:n}=e;const l=(0,r.useRef)(null),[o,c]=(0,r.useState)(!1),[v,h]=(0,r.useState)(!1),[g,_]=(0,r.useState)([]),[y,b]=(0,r.useState)(),[w,C]=(0,r.useState)({}),[k,S]=(0,r.useState)({}),[N,P]=(0,r.useState)(!1),[E,q]=(0,r.useState)({}),[O,M]=(0,r.useState)(0),[B,W]=(0,r.useState)([]),[R,D]=(0,r.useState)(!1),[z,L]=(0,r.useState)(!1),[F,Z]=(0,r.useState)({imported_measurement_params:[]}),U=!u()(k)&&!d()(k)&&!u()(k[i])&&!d()(k[i]),{outfit_type:V,measurement_revision_id:T,measurement_details:H}=s,Q=!u()(T)||!u()(H)&&(!u()(H.inner_measurement_details)||!u()(H.measurement_image_link));(0,r.useEffect)((()=>{C({}),q({})}),[V]),(0,r.useEffect)((()=>{document.body.style.overflow=R?"hidden":"unset"}),[R]),(0,r.useEffect)((()=>{if(!u()(y)){var e;const t=!u()(y.image_detail)&&!d()(y.image_detail)&&!d()(y.image_detail.image_url);S({...k,[i]:t?{reference_id:y.image_detail.reference_id,short_lived_url:null!==(e=y.image_detail.short_lived_url)&&void 0!==e?e:y.image_detail.image_url}:null})}}),[JSON.stringify(y)]),(0,r.useEffect)((()=>{u()(g)||d()(g)||u()(T)||b(g.find((e=>e.revision_id===T)))}),[T,g]),(0,r.useEffect)((()=>{var e,t;u()(w)||W(null!==(e=null===(t=w[i])||void 0===t?void 0:t.map((e=>e.outfit_type_heading)))&&void 0!==e?e:[])}),[JSON.stringify(w),i]);const X=(0,A.jsxs)(Be,{children:[(0,A.jsx)(m.xv,{fontWeight:500,children:"Add Measurements (In Inches)"}),(0,A.jsx)(Te,{imageMeasurement:k,selectedOutfitChipIndex:i,setImageMeasurement:S,setSelectedRevision:b,setIsMeasurementUpdated:P,setIsLoading:c})]}),G=()=>{var e;null===(e=l.current)||void 0===e||e.show(),h(!0),$()},Y=()=>{var e;h(!1),null===(e=l.current)||void 0===e||e.hide(),M(0)},{customer_details:K}=(0,a.v9)((e=>e.createOrderReducer)),$=async()=>{try{c(!0),console.log("Data being passed:");const e=await x.h.getRequest(`measurement/revisions?customer_id=${null===K||void 0===K?void 0:K.customer_id}&outfit_type=${V}`),{status:t,data:i}=e;if(t&&!d()(i)){let e=i.data.length+1;const t=i.data.map((t=>(e--,{...t,label:`Measurement ${e}`,value:`Measurement ${e}`})));b(t[0]),_(t)}}catch(e){e instanceof Error&&(0,m.Vy)("error",e.message,"measurement-revisions")}c(!1)};return console.log(w),(0,A.jsxs)(Me,{className:"w-full h-[200%] bg-blac flex items-center",children:[!location.pathname.includes("selectcustomer")&&(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:"Add Measurements"}),!location.pathname.includes("selectcustomer")&&(0,A.jsx)(m.zx,{appearance:"outlined",size:"small",bgColor:Q?"var(--color-nightRider)":"primary",leadingIcon:Q?(0,A.jsx)(f.dY,{color:"#323232"}):(0,A.jsx)(f.pO,{color:"var(--color-primary)"}),onClick:G,children:(0,A.jsx)(m.xv,{fontWeight:500,color:Q?"var(--color-nightRider)":"primary",children:Q?"Edit":"Add"})}),location.pathname.includes("selectcustomer")&&(0,A.jsx)("div",{onClick:G,className:"w-full h-full bg-slate-60 ",children:s.measurement_details&&(0,A.jsx)(J.ffH,{className:"text-[1.5rem] cursor-pointer absolute top-1 right-1 m-2",onClick:G})}),(0,A.jsx)(m.u_,{ref:l,size:"xl",headerComponent:X,saveButtonText:O<B.length-1&&!U?"Next":"Save",closeButtonText:0===O?"Close":"Back",onModalClose:()=>{0===O||U?Y():M(O-1)},onModalSuccess:async()=>{if(O<B.length-1&&!U)M(O+1);else if(N){const{formatedMeasurementData:t,isValidMeasurement:r}=(()=>{let e=!0;if(U){if(!u()(k)&&!u()(k[i])){var t,r;return{formatedMeasurementData:{customer_id:null===K||void 0===K?void 0:K.customer_id,outfit_type:V,scale:"inch",reference_id:null!==(t=null===(r=k[i])||void 0===r?void 0:r.reference_id)&&void 0!==t?t:""},isValidMeasurement:e}}}else{const t=[...E[i]];if(Ee()(w[i],((i,r)=>{Ee()(i.measurement_details_list,((i,a)=>{if(!u()(i.value)&&""!==i.value){const{valid:s,message:n}=(0,p.EM)(i.value,j);t[r][a]=n,s||(e=!1)}}))})),q({...E,[i]:t}),e)return{formatedMeasurementData:{customer_id:null===K||void 0===K?void 0:K.customer_id,outfit_type:V,scale:"inch",measurements:Ie()(w[i],((e,t)=>(t.measurement_details_list.forEach((t=>{u()(t)||u()(t.value)||""===t.value||(e={...e,[t.name]:parseFloat(t.value)})})),e)),{})},isValidMeasurement:e}}return{formatedMeasurementData:{},isValidMeasurement:!1}})();if(!d()(t)&&r){try{c(!0);const e=await x.h.postRequest("measurement/",t),{status:i,data:r}=e;if(i&&!d()(r)){const{measurement_revision_id:e}=r;n(e,"measurement_revision_id"),Y()}}catch(e){e instanceof Error&&(0,m.Vy)("error",e.message,"save-measurement")}c(!1)}}else n(null===y||void 0===y?void 0:y.revision_id,"measurement_revision_id"),Y()},children:(0,A.jsxs)("div",{className:"w-full h-fit flex flex-col  relative",children:[(0,A.jsx)(Xe,{isOpen:R,onClose:()=>h(!R),onConfirm:async()=>{try{c(!0);const e=O+1,t=await x.h.getRequest(`customers/${null===K||void 0===K?void 0:K.customer_id}/outfit/${V}/import_measurement?outfit_side=${e}`),{status:r,data:a}=t;if(!r||d()(a)||d()(a.imported_measurement_params))(0,m.Vy)("error","No measurements available to import","import-measurements");else{const e=Ie()(a.imported_measurement_params,((e,t)=>(e[t.key]=t.value,e)),{}),t={...w};d()(t[i])||(t[i]=t[i].map((t=>{const i=t.measurement_details_list.map((t=>void 0!==e[t.name]?{...t,value:e[t.name].toString()}:t));return{...t,measurement_details_list:i}})),C(t),P(!0),(0,m.Vy)("success","Measurements imported successfully","import-measurements"))}}catch(e){e instanceof Error?(0,m.Vy)("error",e.message,"import-measurements"):(0,m.Vy)("error","Failed to import measurements","import-measurements")}finally{c(!1),D(!1)}},onCancel:()=>{console.log("User cancelled"),D(!R)},title:"Confirm Import!",message:"Do you want to fill the measurements with the imported values?",subtitle:"This will replace the current measurements"}),(0,A.jsx)(Ye,{isOpen:z,onClose:()=>L(!1),data:F,title:`${s.outfit_alias||"Outfit"} Measurements`}),(0,A.jsx)("div",{className:"h-[94px] w-[calc(100%-62px)] fixed py-3 px-0 z-[800] bg-white",children:(0,A.jsxs)("div",{className:" flex items-center justify-between",children:[(0,A.jsx)(I,{className:" w-[25vw]",label:"Measurement",options:g,value:u()(y)?void 0:{label:y.label,value:y.value},onChange:e=>{b(e),P(!1)},CustomOption:e=>{const{innerProps:t,innerRef:i,isSelected:r}=e,a=!u()(e.data.image_detail)&&!u()(e.data.image_detail.image_url)&&!d()(e.data.image_detail.image_url);return(0,A.jsxs)(De,{$isSelected:r,ref:i,...t,children:[(0,A.jsx)("div",{className:"revision-img",children:a?(0,A.jsx)(f.cM,{}):(0,A.jsx)(f.Mw,{})}),(0,A.jsxs)("div",{className:"revision-text",children:[(0,A.jsx)(m.xv,{color:r?"white":"black",fontWeight:600,children:e.data.label}),(0,A.jsx)(m.xv,{size:"small",color:r?"var(--color-lavender)":"var(--nightRider)",fontWeight:400,children:`Recorded on : ${Oe()(new Date(e.data.created_at)).format("DD/MM/YYYY")}`})]})]})}}),(0,A.jsxs)("div",{className:"flex items-center gap-3 mr-4",children:[(0,A.jsx)("img",{onClick:()=>D(!R),src:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAACMCAYAAABS3P+YAAAACXBIWXMAACxLAAAsSwGlPZapAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAABCRSURBVHgB7d09bBznncfxP5ekJNLASQYNvQCiPU6hCIhhriiAgNJ4bTZXSIjSuDUNXHOVHaQ+mMbVhn0prs2q9RXSQW6uUG7TmIAgvhUGZKXQBJIgCiBjJQUpWSSV/587I86O5pmdmX0l9/sBBrv77MzOLl+e3z7PM/PMkHTYzMzMxIsXL84NDQ1Nvnz5ckKL3tJlTB9PCACgZVq3bujNli7rWrc+2N3dffjs2bMHd+/e3ZAOGpIOmJqaOjc8PFzWD1UmKACgNyxYdLmny/erq6v3pM3aFiBnzpwZ12VW736ky7gAAPpG0Eq5ubW1da9dLZOWA4TgAIADZXNnZ2fh+fPnt1oNkpYC5MKFC7PaRXVZ0oNjU5Pvga730G6PHDnyQG+3bt++3dG+OQAYFDbWrIEwofXseKlUOqd17Fm9/8u0bcIWyfLy8oIUVChAzp8/PzE2Njanb/CcYxULjXs6kHNrZGTk4eLi4qYAALrm4sWL49rSsPHoKa2Pf+1az4JEu7W+KtIayR0gTVodFhS39Pk/ERoA0B/Co2H17hXHgU32pf87bY3ckhxyBcj09PTHejOb8BTBAQAHgNbjl61F4giS75aWlm5KRpkDpFwuz2nf2qXXXmBoaEWbSN8ypgEAB4O1SLR763JS15YOPSysrKxUs7xOpgDRbqv/0KA4Gysu1OQBAPQH15CE1u0PtW7/z2bbDzdbIWh5/Cr24htHjhz5w507d1YFAHAgra2t3Z+cnLyjrRE76ftViOj9fzl16tRb+vxK2vapAaJ9ZTbg0jDmYeExOjr6lXZZPREAwIH26NGjrbfffnslIUQmT548Of7kyZMfXNs6AyRo2vw2WhYJD8Y7AOCQcIWI9j794vTp01vWUknaLjFA7DwP7aL6N707GpYRHgBweKW0RN49fvz4nfX19a34NqWkFxobG/u9NA6qbBIeAHC4WR2vjYf/lvqpGaHxN954Yy5p/ddaINp1dUkTp+HQLm19XF9cXHT2gwEADgdtifxDu622NQeiB09NJHVlNbRArOtKb67EXm+BQ3UBYHBYnW/n+EXL7HBfmzw3WtYQIOPj47PRsxNt3GNkZCTzWYkAgEPjmsS6sjRAPoqu8CpAgtZHw5nmGibfM+4BAIMnmJYq3vs0G22FvAoQHTi3ibZePWGtj6Wlpe8EADCQbH5DSWmFRLuw4mMfdF0BwABztULCO3sBYtcwj8/MODo62vbr5wIADpakVohlht0pBSvEZ9ldYOwDAGCtEM2IhgbF8PBw2W7DAGm49KGOfywLAABqe3u7oRtLM6IeIHb0Vbz7am1t7S8CAICyS5NLpBvLMsOuKVI6duzYZHRFfeLHx48fc1VBAMAe68aya4REy+wSuSXVcKGo+EoAAGjj4kHs8WRJA6OhBaKPfxQAACI0G+IBMmGD6A3jH7u7u1sCAECEdlk19E5pVuwFSMPkWEePHuXwXQBAg/Hx8fjY+HgpfgQW538AAOLi2RB2YQEAkBsBAgAohAABABRCgAAACiFAABwUJwR9hQABcBB8rctPurwM7qMPECAA+t2cLp9HHtv9TwQ9R4AA6HflhLKKoOcIEAD9jrGPPkWAAAAKIUAAAIUQIACAQggQAEAhBAgAoBACBABQCAECACiEAAEAFEKAAAAKIUAAAIUQIACAQggQAEAhBAgAoBACpNFnutxPWP4oAIAGI4KoN3XxEso9AQA0IECAfDypXyEvybwAA4QAAfLxdPnC8dy8AAOEMRAAQCEECACgEAIEAFAIYyAAusEOkbejHKu6+NIbFV2mdPmrLjcELSNAWnciWOL8hLKK1P+A3wwerwRL0rrNtv1Jlz8H22fleq9PgyXKC/bpRcpsX7WEdVvlJezLPt9qsM8i+8v6WU8E+y5HymrBEn1/0fVdvIQyX7As+z9fOwBhTpdr0l2fSD28Qnb/U0FLCJDWfSP1P864D2W/ErJvX/PirnyqunwpyZWN/cN9nrKtH7x2ln9I13v9UvaPIPKkfuJkRdyq4n6/WdnnsZ9L2mcL1YJ95ql0rkryCaBV2a840n4vtcj9/5ds5wLdTyh7VwY7RCrSGM6mGtx2K0Ti4WHmdPkvyfcFDDGMgXSeVWJWcadVknNSr6Si/2ie1L+5zUvzb71VcR9amkc52GelyXpzUq8si+4zPON/XpqHhwTvpxps40l72Htv9ntB61ytx6okf5lpt6TwCPG7bxEB0llhcz0LT5frsv9HHQ+UZualtRDxgn3m+aeaL7DPVipuT+oB12rFMyecs9EtYTdtkqp0NkTSwsOXxlYmCiBAOucdyV9JeVLv0vlCin3Tnpfi39Dzhkd0n59nXPcLab3itvdYleatpGbvA93zW3F341WlMyHSLDw+FLSMMZDO+SZy35rxfrB4kt6y+Cz2OLptOOCb5nPJXqFH93kits8bUj9axco/kPT3/EWwvp+yzpykh0dN9gfNTSXYr+dY31pr70r+AXYbG3ENrrsC9H91OR7c98T9O6g6XnfQ+VKvsF1jSdXgtl1jIlnCwxe0jADpnLAysoG6eWmsSDxx/zNFKzHXtl9LvSJM8hvJHyDRff5OGsMvVJH6eI7n2N5CJO2olrRv/Un7rAb7mpfkb6i2z68l/5E00c9ak/rBANEjvZKO3or+PCviDhCO6nHzpTshQnh0EV1YnVWVeuUT/xbqS/0P+WnBba1LoObYzpPig4Ou8JBgf2nveS5lv3Pibkmk7dMPtq1J/n02Y8ERHikX/Uxhiw/t50t6BV6V1rqzCI8uI0A668uU53yptzCKbNvs+SKValXcFXnIl/Rv2XOOclfro5ZhnxLs0xVceVtbpioMoveKL50JEcKjBwiQzrF+c7/JOisp5b4U27aoZoEVuiHuyrySUFYWd+sj6z59cXdt/Ebyy7pfdIYv7Q0RwqNHCJDOyVLBP81ZnnedrHzJ9w/mqsynEspcg+/2/muSnWtde/08LS66qPqDL+0JEcKjhwgQmNWc67vC0UsoK+d8DZdaynOeZNfulhuK86W1ECE8eowAgclbqaat78Uep03BksdTcbe6yoKDypfmIfJBQnlFCI+eI0BQRJ7us3cc5X+Xzu4XB4cv6RW+l7Esy2uhjQgQdBqVPrLwpfWK3xfCo6sIEJi8h/16OdZ1tTSOS36u9/mToNOsm7AineVL8QDwpTvh0Y2fw4FBgMB4ko+X8pwfe9yucYukM8RDRbrDkJ2dPb4c3N6Xzs5i60v+ICiyTV6e1D97+HO4LiBAsOeDnOtXHOUrGcuMJ/kqokrKcxxZ1Tlz0viz96TYyZt5+JI9EPKs2wr7zF7k8VUpdg7SoUKAwGSZpDHKFTh/TSiriXufeVohVx3l0Xms0H5eQtk70nm+1IMhbW6sG7pckO6MeSR92bkgA47JFBGy6UZqGdazmXs9x3NJzXpf9mchLrpPT9znA/xZcFj5sj+Ls92GwWVfVGrC9Tx6jhYIQhVpfp0MT9LnkHJV5tdS9pmlO+SPKc99I92V1trxBJ3gS/3v7tNgsfs1Qc8RIIiaF3eIVKQ+gOgat6iKuyvBKnlXxft1yj5tX9cl/fobvnRXWoDYZ/EEGBB0YcFEL6Y0L/VWQU32K8uKpFeMtt6XTZ63b46uI1fmpd5FYRNQ2pEub0q9u+KqpJ/JnrbPTvHFffGpq8HiB49XxT12Axx4BAiMDUZ6sv9N3yrHPBWfVeS+NN+HredqbXjy+tUY03wq3W99hGwa/rTuPi+47eThrkDP0YWFUNo1N9JYKGQdh5iX1lsNYWumJr1jn9fPsJ4FiCfAIUWAIORLvuPprSK3qwnOSz7zUrz1UJP6e6xKbz2V7D+rigCHFAGCKDunotmx91Z5WheOHQNf9AioarAfCyA/w/o1qV/G90Ppn5MGfam/n2bdd0WmbAEOBMZAGs1L/m/Uc+K+lGszNV2GpLhWtnXxZf/YezvRzwaz35T98znadeKeL/UA+kb2r1oYPbHQ5rcKj/cvsr+qdL6l4sv+30z4GcJxj/Cqku34WQF9iQCBiy/dG6ReCZYbcnCFnwEYGHRhAQAKIUAAAIUQIACAQggQAEAhBAgAoBACBABQCAECACiE80AGi52c5yeUc01xIB0zCiQgQAbL74IFyMpPKJuT+gwBg3I1SE+SZ6delgFHgABIY7MDJF0RsipYlQHHGAiANDaX10GeYqZTqtK769H0DQIEQDNZZ00eFL705mqYfYcAAdCML/muFXOY+cLP4hUCBEAWvi7vSv1iYIM463BN6q0Ouw6OL9jDIDqAPKqyP4DuyWDwBYkIEABF+YKBRhcWAKAQAgQAUAgBAgAohAABABRSevny5Ua0YGZmZkIAAIiIZ4Nlh7VANmOF4wIAQMTz58/jjYtNC5CGFsj29vZZAQAgYmhoqKFxUSqVNkpauBFbaVIAAIjQwDgXfay9VQ9sDORBtJAAAQDEaVZMxh4/KI2Ojt6LFZ49c+YM4yAAgD0XL14c18ZFQwtEs+Nh6fbt2xuxI7HGT548yTgIAGDPzs5OvPtqw7Jj7zwQTZaG2TW1r2tWAACom4o+0MzY67naCxBNl5XYk+foxgIAnD9/fkIbFb+OlmlmfG+3ewGyurpqaRI9H2RcA+QjAQAMtLGxsde6r4LMaJjK5FZsu1laIQAw8K7EHt8M77wKEO22+pPQCgEABKanp69oNkTPQN+MHrn7KkAWFxctPF5rhVj/lwAABorV/dpddSlWvGBHX4UPGmbjTWqFaP/XxwIAGCjHjh27HG192NjHyMhIQyNjOPrg8ePHL06fPr2tG/0qLNP7WnR6a21t7b4AAA69CxcuzJZKpX+NFX+rPVUNJ56/dj2Q5eXlW5o0DStpiFx+7733mOIEAA4567qyOj9aZq0PzYaF+LqJF5TSQZKqxLqytOzfGQ8BgMPL6ngdtvi93o0egWsD518lrT+cVPjo0aOthK6sce3/Kp84cWJlfX19SwAAh0YYHrGjrqz1cV27rn5I2mbY9WI25hGcB/KLsIwQAYDDxxUe6qZ2Xf2faztngBgdVP/h1KlTE9Ep3gkRADg83n///bNHjhz5LB4eu7u732t4/E/atqkBYrQlsqrdWWV98eNhmYWI9oldsm4ujs4CgIPJjrYaHh6ei9bvRrutHq6srPyh2fZDklG5XP4kPqGW0ZRaePbs2c27d+9uCACg7wVdVh9rcJTjz1nLQ8PjWpbXyRwgZnp62g7tis+LsneIl76RhaWlpZsCAOhLNq6ti12uw6apSprr8JbW499KRrkCxFiTJzhG+LWdBxemurm1tXWPFgkA9IcMwbGp9fd3dh6g5JA7QMzMzMzEixcvkkbsX7GuLb1ZefLkyT0djN8UAEDXWGjY1WVHRkZmNRxsSvbE2dX1uR91TPtadI6rrAoFSEhbIzbR1pW0INnbydDQPbsAu4aK3W4ePXp0o8ibBQC8zr7Ub25u2sFNZ+2oWa1nJ/XWLk2edkmOQq2OqJYCxNgb397etqaRhQnXDwGA/rY387pNnhvMwl5YywESCrq1rJnUtEUCAOi6tgVHqG0BEjU1NXVO+90uaZfVLwkTAOiZdV1Wd3Z2VsLL0LZTRwIkylomP//882SpVLK+ubMaKm/p7Zg+9ZYAANphXccztrSetdu/2ZizXTmw02PN/wQEwwWX6aDPPAAAAABJRU5ErkJggg==",className:"h-[2.3rem] mt-2 aspect-auto cursor-pointer ",alt:""}),(0,A.jsx)("img",{onClick:async()=>{try{c(!0);const e=O+1,t=await x.h.getRequest(`customers/${null===K||void 0===K?void 0:K.customer_id}/outfit/${V}/import_measurement?outfit_side=${e}`),{status:i,data:r}=t;!i||d()(r)||d()(r.imported_measurement_params)?(0,m.Vy)("error","No measurement history available","measurement-history"):(Z(r),L(!0))}catch(e){e instanceof Error?(0,m.Vy)("error",e.message,"measurement-history"):(0,m.Vy)("error","Failed to fetch measurement history","measurement-history")}finally{c(!1)}},src:"data:image/png;base64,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",className:"h-[2.1rem] mt-2 aspect-auto cursor-pointer",alt:"Measurement History"})]})]})}),!U&&(0,A.jsx)(Qe,{customer_id:t,selectedOutfitChipIndex:i,order_items:s,customMeasurementDetails:w,setCustomMeasurementDetails:C,customMeasurementErrors:E,setCustomMeasurementErrors:q,selectedRevision:y,isModalOpen:v,setIsMeasurementUpdated:P,tabIndex:O,setTabIndex:M,tabNameList:B}),U&&(0,A.jsx)(He,{imageMeasurement:k,selectedOutfitChipIndex:i,setImageMeasurement:S,setSelectedRevision:b,setIsMeasurementUpdated:P})]})}),(0,A.jsx)(m.aN,{showLoader:o})]})},Je=e=>{var t,i;const{order_amount_details:r,order_items:a}=e,s=null!==(t=null===a||void 0===a?void 0:a.reduce(((e,t)=>{var i,r,a;return e+(null!==(i=null===t||void 0===t||null===(r=t.price_breakup)||void 0===r||null===(a=r.filter((e=>!e.is_deleted&&""!==e.component)))||void 0===a?void 0:a.reduce(((e,t)=>{var i;return e+t.component_quantity*(null!==(i=null===t||void 0===t?void 0:t.value)&&void 0!==i?i:0)}),0))&&void 0!==i?i:0)}),0))&&void 0!==t?t:0;return{total_amount:s,advance_received:u()(r)||u()(r.advance_received)?void 0:parseFloat(r.advance_received.toString()),balance_due:s-(null!==(i=null===r||void 0===r?void 0:r.advance_received)&&void 0!==i?i:0)}},$e=e=>{var t,i,r,a;const{cloth_images:s,audio_urls:n,...l}=e;return l.cloth_image_reference_ids=null!==(t=null===s||void 0===s?void 0:s.map((e=>e.reference_id)))&&void 0!==t?t:[],l.audio_reference_ids=null!==(i=null===n||void 0===n?void 0:n.map((e=>e.reference_id)))&&void 0!==i?i:[],l.price_breakup=null!==(r=null===l||void 0===l||null===(a=l.price_breakup)||void 0===a?void 0:a.map((e=>({...e,value:u()(null===e||void 0===e?void 0:e.value)?null:parseFloat(e.value.toString())}))))&&void 0!==r?r:[],l.amount_refunded=u()(l.amount_refunded)?null:parseFloat(l.amount_refunded.toString()),l},et=e=>{const{order_items:t,...i}=e,r=t.map((e=>{var t,i,r,a;const{cloth_images:s,audio_urls:n,...l}=e;return l.cloth_image_reference_ids=null!==(t=null===s||void 0===s?void 0:s.map((e=>e.reference_id)))&&void 0!==t?t:[],l.audio_reference_ids=null!==(i=null===n||void 0===n?void 0:n.map((e=>e.reference_id)))&&void 0!==i?i:[],l.price_breakup=null!==(r=null===l||void 0===l||null===(a=l.price_breakup)||void 0===a?void 0:a.map((e=>({...e,value:u()(null===e||void 0===e?void 0:e.value)?null:parseFloat(e.value.toString())}))))&&void 0!==r?r:[],l}));i.order_items=r,i.order_amount_details=Je(e);return{order_details:i}},tt=P.ZP.div`
  display: flex;
  gap: 48px;
`,it=P.ZP.div`
  margin: 12px auto;
`,rt=e=>{var t;let{selectedOutfitChipIndex:i,order_items:s,handleChange:n}=e;const o=(0,r.useRef)(null),c=(0,a.I0)(),{createOrderReducer:p}=(0,a.v9)((e=>e)),{outfit_stitch_options:h,saved_stitch_option_ref_ids:g}=p,[_,y]=(0,r.useState)(!1),[b,j]=(0,r.useState)(0),[w,C]=(0,r.useState)([]),[k,S]=(0,r.useState)(!1),[N,I]=(0,r.useState)(null!==(t=h[i])&&void 0!==t?t:[]),{outfit_type:P,id:E,stitch_option_references:q,order_item_stitch_options:O}=s;(0,r.useEffect)((()=>{var e;I(null!==(e=h[i])&&void 0!==e?e:[])}),[i]),(0,r.useEffect)((()=>{if(!u()(O)&&!d()(O)){const e=N.map((e=>{var t;const{side:i,stitch_options:r}=e,a=null!==(t=O[i])&&void 0!==t?t:[];return{side:i,stitch_options:r.map((e=>{var t;const i=a.find((t=>t.stitch_option_id===e.id));return{...e,value:null!==(t=null===e||void 0===e?void 0:e.value)&&void 0!==t?t:l()(i)?[]:[i.value]}}))}}));I(e);const t=[];Ee()(O,(e=>{e.forEach((e=>t.push(e.order_stitch_option_id)))})),c((0,v.BK)({data:{...g,[i]:t}}))}}),[JSON.stringify(O),JSON.stringify(N)]),(0,r.useEffect)((()=>{var e;C(null!==(e=N.map((e=>e.side)))&&void 0!==e?e:[])}),[JSON.stringify(N)]);const B=async()=>{try{y(!0);const e=await x.h.getRequest(`outfit/${P}/stitch_options`),{status:t,data:i}=e;t&&!d()(i)&&I(i.response.map((e=>{const t=e.stitch_options.map((e=>"counter"===e.type?{...e,value:0}:e));return{...e,stitch_options:t}})))}catch(e){e instanceof Error&&(0,m.Vy)("error",e.message,"stitch-options")}y(!1)},W=()=>{var e;j(0),S(!1),null===(e=o.current)||void 0===e||e.hide()},R=!u()(q)&&!d()(q)||!u()(O)&&!d()(O);return(0,A.jsxs)(tt,{children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:"Stitch Options"}),(0,A.jsx)(m.zx,{appearance:"outlined",size:"small",bgColor:R?"var(--color-nightRider)":"primary",leadingIcon:R?(0,A.jsx)(f.dY,{color:"#323232"}):(0,A.jsx)(f.pO,{color:"var(--color-primary)"}),onClick:()=>{var e;null===(e=o.current)||void 0===e||e.show(),(u()(N)||0==N.length)&&B()},children:(0,A.jsx)(m.xv,{fontWeight:500,color:R?"var(--color-nightRider)":"primary",children:R?"Edit":"Add"})}),(0,A.jsx)(m.u_,{ref:o,title:"Stitch Options",onModalClose:()=>{0===b?W():j(b-1)},onModalSuccess:async()=>{if(b<w.length-1)j(b+1);else{if(k)try{y(!0);const r={stitch_details:(e=>{const t=[];return null===e||void 0===e||e.forEach((e=>{e.stitch_options.forEach((e=>{if(!u()(e.value)){const i=e.value;"counter"===e.type&&"0"===i.toString()||t.push({stitch_option_id:e.id,values:"counter"===e.type?[i.toString()]:i})}}))})),t})(N)},a=await(u()(E)?x.h.postRequest("order_item/stitch_options",r):x.h.putRequest(`order_item/${E}/stitch_options`,r)),{status:s,data:l}=a;if(s&&!d()(l)){var e,t;const r=(null!==(e=null===l||void 0===l||null===(t=l.stitch_summary)||void 0===t?void 0:t.order_stitch_option_list)&&void 0!==e?e:[]).map((e=>e.order_stitch_option_id));n(r,"stitch_option_references"),c((0,v.ci)({data:{...h,[i]:N}})),c((0,v.BK)({data:{...g,[i]:r}})),W()}}catch(r){r instanceof Error&&(0,m.Vy)("error",r.message,"create-stitch-option-error")}else u()(g)||n(g[i],"stitch_option_references"),W();y(!1)}},saveButtonText:b<w.length-1?"Next":"Save",closeButtonText:0===b?"Close":"Back",children:!u()(N)&&N.length>0&&(0,A.jsx)(m.mQ,{defaultIndex:b,isSticky:!1,tabNameList:w,onTabChange:e=>{j(e)},children:N.map(((e,t)=>(0,A.jsx)(it,{children:(0,A.jsx)(M,{formFields:e.stitch_options,onChange:(e,t)=>((e,t)=>{if(!u()(N)){const i=structuredClone(N),r=i[b].stitch_options.map((i=>i.id===t?{...i,value:e}:i));i[b].stitch_options=r,I(i),S(!0)}})(e,t)})},t)))})}),(0,A.jsx)(m.aN,{showLoader:_})]})},at=P.ZP.div`
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;

  .date-field-container {
    width: 50%;
    min-width: 250px;
    max-width: 330px;
  }
`,st=[{label:"Stitching",value:"stitching"},{label:"Alteration",value:"alteration"}],nt=e=>{var t,i,a,s,n;let{selectedOutfitChipIndex:l,customer_id:o,order_items:d,selected_outfits:c,handleChange:p}=e;const m=u()(d)?null:c[d.outfit_type];let x=!0,v=!0;if((0,r.useEffect)((()=>{u()(null===d||void 0===d?void 0:d.order_type)||"alteration"!==d.order_type||(p(null,"measurement_revision_id"),p([],"stitch_option_references"))}),[null===d||void 0===d?void 0:d.order_type]),(0,r.useEffect)((()=>{if(!u()(null===d||void 0===d?void 0:d.delivery_date)){const e=new Date(d.delivery_date),t=new Date(e);t.setDate(e.getDate()-1),p(t.toISOString(),"trial_date")}}),[null===d||void 0===d?void 0:d.delivery_date]),u()(m)||(x=m.stitch_options_exist&&"stitching"===(null===d||void 0===d?void 0:d.order_type)),u()(null===d||void 0===d?void 0:d.order_type)||(v="stitching"===(null===d||void 0===d?void 0:d.order_type)),u()(d))return null;const h=(e,t)=>{p(e,t)};return(0,A.jsxs)(at,{id:"outfit-details",children:[(0,A.jsx)(W,{label:"Type",type:"radio",required:!0,value:null!==(t=null===d||void 0===d?void 0:d.order_type)&&void 0!==t?t:"",options:st,onChange:e=>p(e,"order_type")}),v&&(0,A.jsx)(Ke,{selectedOutfitChipIndex:l,customer_id:o,order_items:d,handleChange:p}),x&&(0,A.jsx)(rt,{selectedOutfitChipIndex:l,order_items:d,handleChange:p}),(0,A.jsx)(B,{label:"Special Instructions",placeholder:"Write Instructions given by customer",type:"textarea",required:!1,value:null!==(i=null===d||void 0===d?void 0:d.special_instructions)&&void 0!==i?i:"",maxLength:800,onChange:e=>p(e,"special_instructions")}),(0,A.jsx)(w,{label:"Record Audio",type:"textarea",required:!1,value:null!==(a=null===d||void 0===d?void 0:d.audio_urls)&&void 0!==a?a:[],multiple:!0,maxUpload:5,onChange:e=>p(e,"audio_urls")}),(0,A.jsx)(B,{label:"Add Inspiration",placeholder:"https://www.google.com",type:"text",required:!1,value:null!==(s=null===d||void 0===d?void 0:d.inspiration)&&void 0!==s?s:"",maxLength:250,onChange:e=>p(e,"inspiration")}),(0,A.jsx)(C.default,{label:"Upload Cloth Images",placeholder:"Upload Cloth Images",type:"file",required:!1,multiple:!0,maxUpload:10,fileTypeRequired:!1,value:null===d||void 0===d?void 0:d.cloth_images,onChange:e=>p(e,"cloth_images")}),(0,A.jsx)("div",{className:"date-field-container",children:(0,A.jsx)(R,{label:"Delivery Date",placeholder:"Select Date",required:!0,value:null===d||void 0===d?void 0:d.delivery_date,valueFormat:"isoString",dateFormat:"dd/MM/yyyy h:mm aa",showTimeSelect:!0,timeIntervals:15,onChange:e=>h(e.toString(),"delivery_date")})}),(0,A.jsx)(k,{label:"Prioritize Order",value:null!==(n=null===d||void 0===d?void 0:d.is_priority_order)&&void 0!==n&&n,onChange:e=>p(e,"is_priority_order")}),(0,A.jsx)("div",{className:"date-field-container",children:(0,A.jsx)(R,{label:"Trial Date",placeholder:"Select Date",required:!1,value:null===d||void 0===d?void 0:d.trial_date,valueFormat:"isoString",dateFormat:"dd/MM/yyyy h:mm aa",showTimeSelect:!0,timeIntervals:15,onChange:e=>h(e.toString(),"trial_date")})})]})},lt=P.ZP.div`
  /* flex: 1; */
  height: inherit;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background-color: var(--color-lavender);
  padding-bottom: 50px;
`,ot=P.ZP.div`
  flex: 1;
  width: inherit;
  display: flex;
  flex-direction: column;
  background-color: var(--color-white);
`,dt=P.ZP.div`
  display: flex;
  flex: 1;
  max-height: calc(-212px + 100vh);
`,ct=P.ZP.div`
  padding-top: 24px;
`,ut=e=>{var t,i;let{formType:n=""}=e;const l=(0,a.I0)(),o=(0,s.s0)(),c=(0,s.UO)(),{itemId:h=""}=c,g=""!==h&&!u()(h),f=(0,r.useRef)(null),_=(0,r.useRef)(null),{createOrderReducer:y,commonDataReducer:b}=(0,a.v9)((e=>e)),{order_details:j,customer_details:w,selected_outfits:C,outfit_list:k}=y,{headerData:S}=b,{order_items:N,order_id:I,order_amount_details:P}=j,E=u()(P)||u()(P.advance_received)||0===P.advance_received,[q,O]=(0,r.useState)(!1),[M,W]=(0,r.useState)(0),[R,D]=(0,r.useState)(-1),[z,L]=(0,r.useState)(!1),[F,Z]=(0,r.useState)({}),[U,V]=(0,r.useState)(!0),T=Object.keys(C).length,H=document.getElementById("header-back-icon");(0,r.useEffect)((()=>{u()(H)||(l((0,ue.J7)({data:{...S,enableHeaderBackButton:!1}})),H.addEventListener("click",(()=>{var e;null===(e=f.current)||void 0===e||e.show()})))}),[H]),(0,r.useEffect)((()=>(window.addEventListener("resize",(()=>{Q()})),()=>{window.removeEventListener("resize",(()=>{})),null===H||void 0===H||H.removeEventListener("click",(()=>{})),l((0,ue.J7)({data:{...S,enableHeaderBackButton:!0}})),l((0,v.r9)()),(0,p.IV)("order_id","")})),[]),(0,r.useEffect)((()=>{Q()}),[T]),(0,r.useEffect)((()=>{if("edit"===n){const e=N.reduce(((e,t)=>{var i;return{...e,[null!==(i=t.id)&&void 0!==i?i:-1]:!u()(t.id)&&!u()(F[t.id])&&F[t.id]}}),{});Z(e)}}),[n,N.length]),(0,r.useEffect)((()=>{const e=N.length>0?N[M].id:null;"edit"!==n||u()(e)||F[e]||$(e)}),[M,n,JSON.stringify(F)]);const Q=()=>{const e=document.getElementById("add-outfit-container"),t=document.getElementById("outfit-details-container");if(!u()(t)){var i;const r=null!==(i=null===e||void 0===e?void 0:e.getBoundingClientRect().height)&&void 0!==i?i:80;t.style.maxHeight=`calc(100vh - 120px - 12px - ${r}px)`,t.style.height=`calc(100vh - 120px - 12px - ${r}px)`}},X=function(e,t){let i=arguments.length>2&&void 0!==arguments[2]?arguments[2]:-1;if("delivery_date"===t||"trial_date"===t){const i=N.map((i=>({...i,[t]:e})));return void l((0,v.q5)({data:{...j,order_items:i}}))}const r=-1===i?M:i;let a=structuredClone(N[r]);a=(0,p.jc)(a,t,e);const s=N.map(((e,t)=>t===r?a:e));l((0,v.q5)({data:{...j,order_items:s}}))},G=async e=>{try{O(!0);const t=N[M];!!u()(t.id)&&u()(e)?await Y():await K(e)}catch(t){t instanceof Error&&(0,m.Vy)("error",t.message,"format-outfit-data-error")}O(!1)},Y=async()=>{try{const e=N[M],t=$e(e),i={order_details:{...j,order_amount_details:Je(j),order_items:[t]}},r=await x.h.postRequest("order_item/",i),{status:a,data:s}=r;if(a&&!d()(s)){const{order_id:i,boutique_order_id:r}=s.order_summary,{id:a,price_breakup:n}=s.order_summary.order_item_summary_list.filter((e=>e.outfit_alias===t.outfit_alias))[0],o={...e,id:a,price_breakup:n.map((e=>({...e,value:u()(e.value)?null:String(e.value)})))},d=N.map(((e,t)=>t===M?o:e));return l((0,v.q5)({data:{...j,order_id:i,boutique_order_id:r,order_items:d}})),(0,p.IV)("order_id",i),{status:!0}}}catch(e){return e instanceof Error&&(0,m.Vy)("error",e.message,"create-outfit-error"),{status:!1}}return{status:!0}},K=async e=>{try{const i=u()(e)?N[M]:e,r=$e(i),a=await x.h.putRequest(`order_item/${i.id}`,r),{status:s,data:n}=a;if(s&&g)o(-1);else if(s&&!d()(n)){var t;const{order_id:a}=n;!u()(n.order_item_summary_list)&&0!==n.order_item_summary_list.length||u()(e)||((0,m.Vy)("success","Order deleted successfully","order-deletions"),setTimeout((()=>{o("/orders-list")}),0));const s=n.order_item_summary_list.filter((e=>e.id===r.id)),d=s.length>0?s[0]:null,c={...i,price_breakup:null!==(t=null===d||void 0===d?void 0:d.price_breakup.map((e=>({...e,value:u()(e.value)?null:String(e.value)}))))&&void 0!==t?t:[]},x=N.map(((t,i)=>i===M&&u()(e)?c:t)).filter(((t,i)=>!(i===R&&!u()(e)&&u()(d))));l((0,v.q5)({data:{...j,order_id:a,order_items:x}})),(0,p.IV)("order_id",a)}}catch(i){i instanceof Error&&(0,m.Vy)("error",i.message,"update-outfit-error")}},J=async()=>{try{O(!0);const e=et(j),t=await x.h.postRequest("order/",e),{status:i,data:r}=t;if(i&&!d()(r)){const{order_id:t,boutique_order_id:i}=r,a=N.map((e=>{const t=r.order_item_summary_list.filter((t=>t.outfit_alias===e.outfit_alias));return{...e,id:t.length>0?t[0].id:-1,price_breakup:t.length>0?t[0].price_breakup.map((e=>({...e,value:u()(e.value)?null:String(e.value)}))):[]}}));return l((0,v.q5)({data:{...j,order_id:t,boutique_order_id:i,order_items:a,order_amount_details:e.order_details.order_amount_details}})),(0,p.IV)("order_id",t),O(!1),{status:!0,order_id:t}}}catch(e){e instanceof Error&&(0,m.Vy)("error",e.message,"create-outfit-error")}return O(!1),{status:!1,order_id:I}},$=async e=>{try{O(!0);const u=await x.h.getRequest(`order_item/${e}`),{status:p,data:m}=u;if(p&&!d()(m)){var t,i,r,a,s,n,o,c;const d={...m,order_type:null!==(t=null===(i=m.type)||void 0===i?void 0:i.toLowerCase())&&void 0!==t?t:"",outfit_type:m.outfit_type_index,cloth_images:null!==(r=m.cloth_image_file_details)&&void 0!==r?r:[],audio_urls:null!==(a=m.audio_file_details)&&void 0!==a?a:[],price_breakup:null!==(s=null!==(n=m.price_breakup_summary_list)&&void 0!==n?n:m.price_breakup)&&void 0!==s?s:[],measurement_revision_id:null!==(o=null===m||void 0===m||null===(c=m.measurement_details)||void 0===c?void 0:c.measurement_revision_id)&&void 0!==o?o:void 0},u=N.map(((e,t)=>t===M?d:e));l((0,v.q5)({data:{...j,order_items:u}})),Z({...F,[e]:!0})}}catch(u){u instanceof Error&&(0,m.Vy)("error",u.message,"get-order-item-error")}O(!1)};return(0,A.jsxs)(lt,{children:[(0,A.jsx)(be,{showOrderSummary:z,customer_details:w,handleSaveOrder:J,handleContinueClick:async()=>{const{status:e,order_id:t}=await J();if(e){if("create"===n){const e=(0,p.Fz)("boutique_id");l((0,v.q5)({data:{boutique_id:e}}))}o(`/orders/${t}?formType=order-summary`)}},handleBackClick:()=>{L(!1)},handleUpdateItem:G,isItemUpdate:g,order_items:N,isValidDetails:U}),!z&&(0,A.jsxs)(ot,{children:[(0,A.jsx)(ge,{order_details:j,selected_outfits:C,outfit_list:k,selectedOutfitChipIndex:M,handleAddNewOutfit:e=>{const t=k.filter((t=>t.outfit_index===e));e in C||l((0,v.yA)({data:{...C,[e]:t[0]}}));const i=(e=>{const t=/[a-z]+\s*(\d*)$/i,i=e.map((e=>{const i=e.outfit_alias.match(t);return i&&i[1]?parseInt(i[1],10):0})).sort(((e,t)=>e-t));let r=0,a=i.length-1;const s=i[0];if(0===i.length||i[0]>0)return 0;for(;r<=a;){const e=Math.floor((r+a)/2);if(i[e]!==e+s){if(0===e||i[e-1]===e-1+s)return e+s;a=e-1}else r=e+1}return i[0]+i.length})(N.filter((t=>t.outfit_type===e))),r=[...N,{outfit_type:e,outfit_alias:0===i?`${t[0].outfit_details_title}`:`${t[0].outfit_details_title} ${i}`,order_type:"stitching"}];l((0,v.q5)({data:{...j,order_items:r}}))},updateOutfitChipIndex:async e=>{U?(await G(),W(e)):(0,m.Vy)("info","Some error in field, Please check","invalid-item-data")},deleteModalRef:_,setOutfitToDeleteIndex:D}),N.length>0&&(0,A.jsxs)(dt,{id:"outfit-details-container",children:[(0,A.jsx)(nt,{order_id:I,selected_outfits:C,selectedOutfitChipIndex:M,order_items:N[M],customer_id:null===j||void 0===j?void 0:j.customer_id,handleChange:X,setIsValidDetails:V}),(0,A.jsx)(Se,{order_items:N[M],handleChange:X,selectedOutfitChipIndex:M,setIsValidDetails:V})]})]}),(0,A.jsx)(m.u_,{ref:f,size:"small",saveButtonText:g?"Save":"Save draft",closeButtonText:"Go back without saving",showCloseIcon:!0,onModalClose:()=>{var e;null===(e=f.current)||void 0===e||e.hide(),o("/orders-list")},onModalSuccess:async()=>{var e;g?await G():await J(),null===(e=f.current)||void 0===e||e.hide(),o("/orders-list")},children:(0,A.jsx)(ct,{children:(0,A.jsx)(m.xv,{color:"black",fontWeight:700,children:"Do you want to save your order to draft?"})})}),(0,A.jsx)(m.u_,{ref:_,size:"small",saveButtonText:"Delete",closeButtonText:"Back",showCloseIcon:!0,onModalClose:()=>{var e;D(-1),null===(e=_.current)||void 0===e||e.hide()},onModalSuccess:async()=>{var e;const t=N[R];if(u()(t.id)){const e=N.filter((e=>e.outfit_alias!==t.outfit_alias));l((0,v.q5)({data:{...j,order_items:e}}))}else await G({...t,is_deleted:!0});M>=R&&W(M>0?M-1:0),D(-1),null===(e=_.current)||void 0===e||e.hide()},title:E?void 0:"Delete outfit ?",children:(0,A.jsx)(ct,{children:E?(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:"Do you really want to delete this outfit?"}):(0,A.jsx)(B,{label:"Refund advance amount",placeholder:"0",type:"text",required:!1,value:null!==(t=null===(i=N[M])||void 0===i?void 0:i.amount_refunded)&&void 0!==t?t:"",onChange:e=>X(e,"amount_refunded")})})}),(0,A.jsx)(m.aN,{showLoader:q})]})},pt=P.ZP.div`
  margin-top: 12px;

  .box {
    min-height: 150px;
    min-width: 30%;
    padding: 24px 12px;
    position: relative;
    border: 1px solid var(--color-ebonyClay);
    border-radius: 8px;
    margin-bottom: 24px;

    &:last-child {
      margin-bottom: 0px;
    }

    .alias {
      position: absolute;
      top: -10px;
      background-color: var(--color-white);
      padding: 0px 2px;
    }

    .details-container {
      display: flex;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .details {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 24px;
      height: 60px;
      width: 250px;
      padding-right: 12px;

      border: 1px solid var(--color-ebonyClay);

      .img-title-container {
        display: flex;
        gap: 8px;
        align-items: center;
        justify-content: start;

        .img-div {
          width: 75px;
          height: 60px;
          background-color: var(--color-white);
          box-shadow: 2px 1px 6px 0px rgba(0, 0, 0, 0.15);

          img {
            width: inherit;
            height: inherit;
          }
        }

        .title-text {
          word-wrap: break-word;
        }
      }
    }

    .stitch-option-summary {
      /* margin-top: 16px; */
    }

    .stitch-detail-container {
      margin-top: 12px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }

    .stitch-item {
      display: flex;
      gap: 8px;
    }
  }

  .image-container {
    margin-bottom: 12px;
  }
`,mt=e=>{let{customMeasurementDetails:t,measurementImageLink:i,stitchOptions:r}=e;const a=t.length>1,s=Object.keys(r),n=!d()(i),o=t.length>0;return n||o?(0,A.jsxs)("div",{children:[!location.pathname.includes("order_tracking")&&(0,A.jsx)(m.xv,{fontWeight:500,color:"black",children:"Measurement"}),(0,A.jsxs)(pt,{children:[o&&!n&&t.map(((e,t)=>{const i=e.outfit_type_heading.toLowerCase().includes("top")?"Top":"Bottom",n=s.find((e=>i.toLowerCase().includes(e.toLowerCase()))),o=!u()(s)&&!d()(r)&&(a?!l()(n)&&r[n].length>0:r[s[0]].length>0);return e.measurement_details_list.length>0||o?(0,A.jsxs)("div",{className:"box",children:[a&&(0,A.jsx)("div",{className:"alias",children:(0,A.jsx)(m.xv,{fontWeight:600,children:i})}),e.measurement_details_list.length>0&&!location.pathname.includes("order_tracking")&&(0,A.jsx)("div",{className:"details-container",children:e.measurement_details_list.map(((e,t)=>(0,A.jsxs)("div",{className:"details",children:[(0,A.jsxs)("div",{className:"img-title-container",children:[(0,A.jsx)("div",{className:"img-div",children:(0,A.jsx)("img",{src:e.image_link,alt:"type-pic"})}),(0,A.jsx)(m.xv,{fontWeight:500,size:"small",className:"title-text",children:e.title})]}),(0,A.jsx)(m.xv,{fontWeight:500,size:"small",children:e.value})]},t)))}),o&&(0,A.jsxs)("div",{className:"stitch-option-summary",children:[(0,A.jsx)(m.xv,{fontWeight:700,children:"Stitch Options"}),(0,A.jsxs)("div",{className:"stitch-detail-container",children:[a&&!l()(n)&&r[n].map(((e,t)=>e.value&&e.value.trim()&&(0,A.jsxs)("div",{className:"stitch-item",children:[(0,A.jsx)(m.xv,{size:"small",fontWeight:700,children:`${e.label} :`}),(0,A.jsx)(m.xv,{size:"small",fontWeight:500,children:e.value})]},t))),!a&&r[s[0]].map(((e,t)=>e.value&&e.value.trim()&&(0,A.jsxs)("div",{className:"stitch-item",children:[(0,A.jsx)(m.xv,{size:"small",fontWeight:700,children:`${e.label} :`}),(0,A.jsx)(m.xv,{size:"small",fontWeight:500,children:e.value})]},t)))]})]})]},t):null})),n&&(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)(C.default,{type:"file",required:!1,multiple:!0,maxUpload:10,value:i?[{reference_id:"",short_lived_url:i}]:[],disabled:!0,className:"image-container"}),s.map(((e,t)=>{const i=s.length>1,a=e.toLowerCase().includes("top")?"Top":"Bottom",n=r[e].length>0;return(0,A.jsxs)("div",{className:"box",children:[i&&(0,A.jsx)("div",{className:"alias",children:(0,A.jsx)(m.xv,{fontWeight:600,children:a})}),n&&(0,A.jsxs)("div",{className:"stitch-option-summary",children:[(0,A.jsx)(m.xv,{fontWeight:700,children:"Stitch Options"}),(0,A.jsx)("div",{className:"stitch-detail-container",children:r[e].map(((e,t)=>(0,A.jsxs)("div",{className:"stitch-item",children:[(0,A.jsx)(m.xv,{size:"small",fontWeight:700,children:`${e.label} :`}),(0,A.jsx)(m.xv,{size:"small",fontWeight:500,children:e.value})]},t)))})]})]},t)}))]})]})]}):null},xt=e=>{switch(e){case"Accepted":return"var(--color-maroon)";case"Under Cutting":return"var(--color-darkGoldenrod)";case"Under Stitching":return"var(--color-pumpkin)";case"Under Finishing":return"var(--color-denim)";case"Completed":case"Delivered":return"var(--color-green)";default:return"var(--color-black)"}},vt=(P.ZP.div`
  width: 100%;
  height: 100%;
`,P.ZP.div`
  height: 60px;
  width: 100%;
  //position: fixed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background-color: var(--color-white);
  border-top-left-radius: 8px;
  border-bottom: 1px solid var(--color-darkGray);
  flex-wrap: wrap;

  .menu-container {
    position: relative;
    width: 250px;
    height: 280px;

    .menu-item {
      cursor: pointer;
      padding: 4px 0px 4px 12px;

      &:hover {
        background-color: var(--color-primary);
        color: var(--color-white);
      }
    }
  }

  .header-btn-container {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
  }
`,P.ZP.div`
  height: calc(100% - 60px);
  overflow-y: auto;
  margin-top: 5px;
  margin-bottom: 50px;
  padding: 5px 10px;
  display: flex;
  flex-direction: column;
  gap: 24px;

  .inspiration-text {
    margin-top: 10px;
    cursor: pointer;
  }
`,P.ZP.div`
  display: flex;
  justify-content: start;
  align-content: center;
  flex-wrap: wrap;
  gap: 10px;
`,P.ZP.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 40px;
  cursor: pointer;

  border: ${e=>{let{isSelected:t=!1}=e;return t?"1px solid #3F3F70":"1px solid rgba(189, 190, 194, 0.4)"}};

  background-color: ${e=>{let{isSelected:t=!1}=e;return t?"rgba(77, 122, 255, 0.10)":"var(--color-white)"}};

  img {
    width: 24px;
    height: 24px;
  }
`),ht=(P.ZP.div`
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 12px;

  .info-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .info-item-right {
    display: flex;
    justify-content: start;
    align-items: start;
    gap: 12px;
  }
`,P.ZP.div`
  padding: 8px 12px;
  border-radius: 8px;
  background-color: ${e=>{let{status:t=""}=e;return(e=>{switch(e){case"Accepted":return"rgba(255, 235, 220, 0.60)";case"Under Cutting":return"#FFFBE4;";case"Under Stitching":return"#FFF7F0;";case"Under Finishing":return"rgba(110, 98, 244, 0.18)";case"Completed":return"#EEF7FF";case"Delivered":return"#EEFFEB";default:return"var(--color-solitude)"}})(t)}};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`,(0,P.ZP)(m.xv)`
  color: ${e=>{let{status:t=""}=e;return xt(t)}};
`,P.ZP.div`
  position: relative;
  width: 150px;
  margin: 8px 0px;
`,(0,P.ZP)(m.xv)`
  padding: 4px 12px;
  color: ${e=>{let{status:t=""}=e;return xt(t)}};

  &:hover {
    background-color: var(--color-primary);
    color: var(--color-white);
  }
`,P.ZP.div`
  height: inherit;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background-color: var(--color-lavender);
`),gt=P.ZP.div`
  height: 60px;
  display: flex;
  justify-content: right;
  align-items: center;
  gap: 12px;
  background-color: var(--color-white);
  padding: 20px;
  z-index: 100;
`,ft=P.ZP.div`
  flex: 1;
  width: inherit;
  display: flex;
  gap: 12px;
  background-color: var(--color-white);
  padding: 20px;

  .left-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;

    .outfit-list {
      display: flex;
      justify-content: start;
      align-content: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .outfit-details-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: calc(100vh - 210px);
      overflow-y: auto;
      padding-right: 12px;
      padding-bottom: 24px;

      .inspiration-text {
        margin-top: 10px;
        cursor: pointer;
      }
    }
  }

  .right-container {
    flex: 0.4;
    display: flex;
    flex-direction: column;
    gap: 24px;

    .customer-box {
      border: 1px solid var(--color-ebonyClay);
      border-radius: 4px;
      padding: 20px;
      flex-direction: column;
      gap: 4px;

      .box-item {
        display: flex;
        justify-content: start;
        align-items: start;
        gap: 12px;
      }
    }

    .amount-summary-container {
      height: calc(100vh - 250px);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
      padding: 0px 12px 20px 0px;
    }

    .outfit-price-list {
      margin-top: 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;

      .price-breakup-list {
        margin: 8px 0px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-left: 8px;
      }
      .date-field-style {
        padding-left: 8px;
      }
    }

    .outfit-summary-amount-box {
      background-color: rgba(238, 242, 255, 1);
      border-radius: 4px;
      padding: 12px 20px;

      .amount-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    }

    .amount-box {
      background-color: rgba(238, 242, 255, 1);
      border-radius: 4px;
      min-height: 40px;
      padding: 12px 20px;

      .amount-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    }

    .advance-amount-box {
      min-height: 40px;
      padding: 12px 20px;
      //display: flex;
      display: none;
      justify-content: space-between;
      align-items: center;
      border-radius: 4px;
      border: 1px solid var(--color-ebonyClay);

      .amount-field {
        width: 100px;
        height: 30px;
      }
    }
  }
`,_t=()=>{var e,t,i,n,l,o,c,h,g,_,y;const b=(0,a.I0)(),k=(0,s.s0)(),{createOrderReducer:S}=(0,a.v9)((e=>e)),{order_details:N,customer_details:I,selected_outfits:P}=S,{order_items:E,order_status:q,order_id:O,boutique_order_id:M,order_amount_details:W}=N,R="Drafted"===q,[D,z]=(0,r.useState)(!1),[L,F]=(0,r.useState)(),[Z,U]=(0,r.useState)({}),V=Object.keys(P).length;(0,r.useEffect)((()=>(window.addEventListener("resize",(()=>{T()})),()=>{window.removeEventListener("resize",(()=>{}))})),[]),(0,r.useEffect)((()=>{T()}),[V]),(0,r.useEffect)((()=>{const e=E.reduce(((e,t)=>{var i;return{...e,[null!==(i=t.id)&&void 0!==i?i:-1]:!u()(t.id)&&!u()(Z[t.id])&&Z[t.id]}}),{});U(e),F(E.length>0?E[0].id:void 0)}),[E.length]);const T=()=>{const e=document.getElementById("outfit-list"),t=document.getElementById("outfit-details-container");if(!u()(t)){var i;const r=null!==(i=null===e||void 0===e?void 0:e.getBoundingClientRect().height)&&void 0!==i?i:80;t.style.height=`calc(100vh - 120px -  120px - 24px - ${r}px)`}};(0,r.useEffect)((()=>{u()(L)||Z[L]||H(L)}),[L]);const H=async e=>{try{z(!0);const t=await Q(e);if(!d()(t)){const i=E.map((i=>i.id===e?t:i));b((0,v.q5)({data:{...N,order_items:i}}))}}catch(t){t instanceof Error&&(0,m.Vy)("error",t.message,"get-order-item-details-error")}U({...Z,[e]:!0}),z(!1)},Q=async e=>{try{const l=await x.h.getRequest(`order_item/${e}`),{status:o,data:c}=l;if(o&&!d()(c)){var t,i,r,a,s,n;return{...c,order_type:null!==(t=null===(i=c.type)||void 0===i?void 0:i.toLowerCase())&&void 0!==t?t:"",outfit_type:c.outfit_type_index,cloth_images:null!==(r=c.cloth_image_file_details)&&void 0!==r?r:[],audio_urls:null!==(a=c.audio_file_details)&&void 0!==a?a:[],price_breakup:null!==(s=null!==(n=c.price_breakup_summary_list)&&void 0!==n?n:c.price_breakup)&&void 0!==s?s:[]}}}catch(l){l instanceof Error&&(0,m.Vy)("error",l.message,"get-order-item-error")}return{}},X=E.find((e=>e.id===L));return(0,A.jsxs)(ht,{children:[(0,A.jsxs)(gt,{children:[(0,A.jsx)(m.zx,{appearance:"outlined",bgColor:"var(--color-nightRider)",onClick:async()=>{try{z(!0);const e=et(N),t=await x.h.postRequest("order/",e),{status:i,data:r}=t;if(i&&!d()(r)){const{order_id:e}=r,t=E.map(((e,t)=>({...e,id:r.order_item_summary_list[t].id,price_breakup:e.price_breakup.map(((e,i)=>({...e,id:r.order_item_summary_list[t].price_breakup[i].id})))})));b((0,v.q5)({data:{...N,order_id:e,order_items:t}})),R||k("/orders-list")}}catch(e){e instanceof Error&&(0,m.Vy)("error",e.message,"update-order-error")}z(!1)},children:R?"Save as draft":"Submit"}),R&&(0,A.jsx)(m.zx,{trailingIcon:(0,A.jsx)(f.AD,{}),onClick:async()=>{try{var e;z(!0);const t=(0,p.Fz)("boutique_id"),i=await x.h.postRequest(`order/${O}/confirm?boutique_id=${t}`,{order_details:{order_amount_details:{...W,advance_received:parseFloat((null!==(e=null===W||void 0===W?void 0:W.advance_received)&&void 0!==e?e:0).toString())}}}),{status:r}=i;r&&k("/orders-list")}catch(t){t instanceof Error&&(0,m.Vy)("error",t.message,"confirm-order-error")}z(!1)},children:"Confirm Order"})]}),(0,A.jsxs)(ft,{children:[(0,A.jsxs)("div",{className:"left-container",children:[(0,A.jsx)("div",{className:"outfit-list",children:E.map(((e,t)=>{var i;const r=P[e.outfit_type];return u()(r)?null:(0,A.jsxs)(vt,{isSelected:!u()(L)&&L===e.id,onClick:()=>F(e.id),children:[(0,A.jsx)("img",{src:null!==(i=null===r||void 0===r?void 0:r.outfit_link)&&void 0!==i?i:"",alt:r.outfit_name}),(0,A.jsx)(m.xv,{size:"small",fontWeight:600,color:"black",children:e.outfit_alias})]},t)}))}),!u()(X)&&(0,A.jsxs)("div",{className:"outfit-details-container",children:[(0,A.jsx)(mt,{customMeasurementDetails:null!==(e=null===(t=X.measurement_details)||void 0===t?void 0:t.inner_measurement_details)&&void 0!==e?e:[],measurementImageLink:null!==(i=null===X||void 0===X||null===(n=X.measurement_details)||void 0===n?void 0:n.measurement_image_link)&&void 0!==i?i:"",stitchOptions:null!==(l=null===X||void 0===X?void 0:X.order_item_stitch_options)&&void 0!==l?l:{}}),!d()(X.special_instructions)&&(0,A.jsx)(B,{label:"Special Instructions",placeholder:"Write Instructions given by customer",type:"textarea",required:!1,value:null!==(o=X.special_instructions)&&void 0!==o?o:"",disabled:!0}),!d()(X.audio_file_details)&&(0,A.jsx)(w,{label:"Record Audio",type:"file",required:!1,value:null!==(c=X.audio_file_details)&&void 0!==c?c:[],multiple:!0,maxUpload:5,disabled:!0}),!d()(X.inspiration)&&(0,A.jsxs)("div",{children:[(0,A.jsx)(m.xv,{fontWeight:500,children:"Add Inspiration"}),(0,A.jsx)("div",{className:"inspiration-text",onClick:()=>{const e=X.inspiration.includes("https://")?X.inspiration:`https://${X.inspiration}`;window.open(e,"_blank")},children:(0,A.jsx)(m.xv,{color:"primary",fontWeight:400,children:null!==(h=X.inspiration)&&void 0!==h?h:""})})]}),!d()(X.cloth_images)&&(0,A.jsx)(C.default,{label:"Upload Cloth Images",placeholder:"Upload Cloth Images",type:"file",required:!1,multiple:!0,maxUpload:10,value:null!==(g=X.cloth_images)&&void 0!==g?g:[],disabled:!0})]})]}),(0,A.jsxs)("div",{className:"right-container",children:[(0,A.jsxs)("div",{className:"customer-box",children:[(0,A.jsxs)("div",{className:"box-item",children:[(0,A.jsx)(m.xv,{fontWeight:600,children:"Customer Name:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:I.customer_name})]}),(0,A.jsxs)("div",{className:"box-item",children:[(0,A.jsx)(m.xv,{fontWeight:600,children:"Order Number:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:M})]}),(0,A.jsxs)("div",{className:"box-item",children:[(0,A.jsx)(m.xv,{fontWeight:600,children:"Trial Date:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:500,children:u()(X)||u()(X.trial_date)||d()(X.trial_date)?"-":new Date(X.trial_date).toDateString()})]})]}),(0,A.jsxs)("div",{className:"amount-summary-container",children:[(0,A.jsxs)("div",{className:"outfit-summary-amount-box",children:[(0,A.jsx)(m.xv,{size:"large",fontWeight:600,children:"Order Summary"}),(0,A.jsx)("div",{className:"outfit-price-list",children:E.map(((e,t)=>{var i,r,a;const s=null!==(i=null===e||void 0===e||null===(r=e.price_breakup)||void 0===r?void 0:r.reduce(((e,t)=>{var i;return e+(null!==(i=null===t||void 0===t?void 0:t.value)&&void 0!==i?i:0)*t.component_quantity}),0))&&void 0!==i?i:0;return(0,A.jsxs)("div",{children:[(0,A.jsxs)("div",{className:"amount-item",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:e.outfit_alias}),(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:`${je.dp.rupee} ${(0,p.lg)(null!==s&&void 0!==s?s:0)}`})]}),(0,A.jsx)("div",{className:"price-breakup-list",children:null===e||void 0===e||null===(a=e.price_breakup)||void 0===a?void 0:a.map(((e,t)=>{var i;return(0,A.jsxs)("div",{className:"amount-item",children:[(0,A.jsx)(m.xv,{size:"small",color:"black",fontWeight:500,children:e.component}),(0,A.jsxs)(m.xv,{size:"small",color:"black",fontWeight:500,children:[`${e.component_quantity} x ${e.value} = `,` ${je.dp.rupee} ${(0,p.lg)(e.component_quantity*(null!==(i=null===e||void 0===e?void 0:e.value)&&void 0!==i?i:0))}`]})]},t)}))}),(0,A.jsxs)(m.xv,{size:"small",fontWeight:500,className:"date-field-style",children:[`Delivery Date: ${new Date(e.delivery_date).toDateString()}`," "]})]},t)}))})]}),!u()(W)&&(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("div",{className:"amount-box",children:(0,A.jsxs)("div",{className:"amount-item",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:"Total:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:`${je.dp.rupee} ${(0,p.lg)(null!==(_=null===W||void 0===W?void 0:W.total_amount)&&void 0!==_?_:0)}`})]})}),(0,A.jsxs)("div",{className:"advance-amount-box",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:"Advance (if any):"}),(0,A.jsx)(B,{type:"text",required:!1,value:W.advance_received,placeholder:"0",className:"amount-field",regex:j,onChange:e=>((e,t)=>{var i;let r=structuredClone(N);r=(0,p.jc)(r,t,e);const a=(null!==(i=null===W||void 0===W?void 0:W.total_amount)&&void 0!==i?i:0)-(null!==e&&void 0!==e?e:0);r=(0,p.jc)(r,"order_amount_details.balance_due",a),b((0,v.q5)({data:{...r}}))})(e,"order_amount_details.advance_received")})]}),(0,A.jsx)("div",{className:"amount-box",children:(0,A.jsxs)("div",{className:"amount-item",children:[(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:"Balance Due:"}),(0,A.jsx)(m.xv,{color:"black",fontWeight:600,children:`${je.dp.rupee} ${(0,p.lg)(null!==(y=null===W||void 0===W?void 0:W.balance_due)&&void 0!==y?y:0)}`})]})})]})]})]})]}),(0,A.jsx)(m.aN,{showLoader:D})]})},yt=()=>{const e=(0,a.I0)(),t=(0,s.s0)(),i=(0,s.UO)(),n=(0,s.TH)(),[o,c]=(0,r.useState)(""),[h,g]=(0,r.useState)(""),[f,_]=(0,r.useState)(!1),[y,b]=(0,r.useState)(),{createOrderReducer:j}=(0,a.v9)((e=>e)),{order_details:w}=j,{id:C="",itemId:k=""}=i,S=(0,p.Fz)("order_id");(0,r.useEffect)((()=>{const i=(0,p.Fz)("boutique_id");e((0,v.q5)({data:{...w,boutique_id:i}}));const r="order-summary"===new URLSearchParams(n.search.substring(1)).get("formType")?"order-summary":"edit";return u()(S)||""===S?u()(w)||""!=C||(u()(w.customer_id)?t("/select-customer"):(u()(w.order_items)||0===w.order_items.length)&&t("/select-outfit")):t(`/orders/${S}?formType=${r}`),()=>{e((0,v.eS)()),(0,p.IV)("order_id","")}}),[]),(0,r.useEffect)((()=>{b(C)}),[C]),(0,r.useEffect)((()=>{u()(y)||""===y||N()}),[y]),(0,r.useEffect)((()=>{var e;const t=new URLSearchParams(n.search.substring(1));c(null!==(e=t.get("formType"))&&void 0!==e?e:"create")}),[n.search]),(0,r.useEffect)((()=>{const e=n.pathname.split("/");e.length>1&&g(e[1])}),[n.pathname]);const N=async()=>{try{var t,i;_(!0);const o=(0,p.Fz)("boutique_id"),c=await x.h.getRequest(`order/${C}?boutique_id=${o}`),{status:m,data:h}=c;let g={boutique_id:o,order_items:[]};var r,a,s,n,l;if(m&&!d()(h))e((0,v.gg)({data:null!==(r=h.customer_details)&&void 0!==r?r:{}})),g={...g,customer_id:null!==(a=null===h||void 0===h||null===(s=h.customer_details)||void 0===s?void 0:s.customer_id)&&void 0!==a?a:void 0,order_id:null!==(n=null===h||void 0===h?void 0:h.order_id)&&void 0!==n?n:void 0,boutique_order_id:null!==(l=null===h||void 0===h?void 0:h.boutique_order_id)&&void 0!==l?l:void 0,order_amount_details:null===h||void 0===h?void 0:h.order_amount_details,order_status:h.order_status};const f=await x.h.getRequest(`order_item?order_id=${C}`),{status:y,data:b}=f;y&&!d()(b)&&(g={...g,order_items:u()(k)||""===k?b.data.map((e=>{var t,i;return{outfit_type:e.outfit_type_index,outfit_alias:e.outfit_alias,delivery_date:e.delivery_date,price_breakup:null!==(t=null!==(i=e.price_breakup_summary_list)&&void 0!==i?i:e.price_breakup)&&void 0!==t?t:[],id:e.id}})):b.data.filter((e=>e.id==k)).map((e=>{var t,i;return{outfit_type:e.outfit_type_index,outfit_alias:e.outfit_alias,delivery_date:e.delivery_date,price_breakup:null!==(t=null!==(i=e.price_breakup_summary_list)&&void 0!==i?i:e.price_breakup)&&void 0!==t?t:[],id:e.id}}))},I(h.customer_details.gender,b.data)),e((0,v.q5)({data:{...w,...g,customer_id:null!==(t=null===h||void 0===h||null===(i=h.customer_details)||void 0===i?void 0:i.customer_id)&&void 0!==t?t:void 0}}))}catch(o){o instanceof Error&&(0,m.Vy)("error",o.message,"get-order-details-error")}_(!1)},I=async(t,i)=>{if(!u()(t)&&!d()(t))try{const r=await x.h.getRequest(`outfit/?gender=${t}`),{status:a,data:s}=r;a&&e((0,v.ys)({data:s}));const n=i.reduce(((e,t)=>({...e,[t.outfit_type_index]:s.find((e=>e.outfit_index===t.outfit_type_index))})),{});e((0,v.yA)({data:n}))}catch(r){r instanceof Error&&(0,m.Vy)("error",r.message,"get-all-outfits-error")}},P=(0,r.useCallback)((()=>l()(w)||"select-customer"===h||l()(w.customer_id)&&d()(C)?(0,A.jsx)(te,{}):!l()(w.order_items)&&0===w.order_items.length&&d()(C)||"select-outfit"===h?(0,A.jsx)(ce,{}):l()(w.order_items)||"orders"!==h||"create"!==o&&"edit"!==o?"order-summary"===o&&!l()(w.order_items)&&w.order_items.length>0?(0,A.jsx)(_t,{}):null:(0,A.jsx)(ut,{formType:o})),[w,o,h,C]);return""===o?null:(0,A.jsxs)(A.Fragment,{children:[P(),(0,A.jsx)(m.aN,{showLoader:f})]})}}}]);
//# sourceMappingURL=270.9c75db9d.chunk.js.map