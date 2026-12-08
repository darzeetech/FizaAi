"use strict";(self.webpackChunktrishul=self.webpackChunktrishul||[]).push([[724],{4724:(e,i,a)=>{a.r(i),a.d(i,{default:()=>k});var r=a(2791),l=a(2854),s=a.n(l),t=a(2530),o=a.n(t),n=a(1865),c=a(1081),d=a(6364),p=a.n(d),u=a(3629),m=a.n(u);const h=a.p+"static/media/updateprofile.21e5c38ac53ac27de0dfb06923a40e1f.svg";var g=a(3352),x=a(2186),f=a(9093),v=a(8462);const j=v.ZP.div`
  .imgaes-container {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  .input-file {
    width: 0.1px;
    height: 0.1px;
    opacity: 0;
    overflow: hidden;
    position: absolute;
    z-index: 1;
  }
  .input-label {
    width: 105px;
    height: 115px;
    border: 1px;
    border-radius: 8px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .imgae-wrapper {
    position: relative;
    cursor: pointer;

    .cross-icon-container {
      position: absolute;
      right: -2px;
      top: -2px;
      background-color: var(--color-white);
      border: 1px solid var(--color-black);
      border-radius: 50%;
      width: 14px;
      height: 14px;
      display: flex;
      justify-content: center;
      align-items: center;
      cursor: pointer;
    }
  }
  .images {
    width: 115px;
    height: 115px;

    border: 1px dashed var(--color-ghost);
    border-radius: 8px;
  }
`,b=v.ZP.div`
  display: flex;
  margin-bottom: 4px;

  .mandatory {
    vertical-align: sub;
  }
`,y=(0,v.ZP)(x.Z)`
  margin-bottom: 10px;
`,w=v.ZP.div`
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;

  img {
    height: 380px;
  }
`;var N=a(184);const _=e=>{const{label:i="",className:a="",type:l="file",value:t=[],multiple:o=!1,maxUpload:n=1,disabled:c=!1,required:d=!1,accept:u="image/png, image/jpeg, image/jpg",errorMessage:v="",onUpload:_,handleDeleteImage:k,...Z}=e,P=(0,r.useRef)(null),[C,I]=(0,r.useState)(),A=!p()(v),q=!c&&(o&&m()(t)?t.length<n:p()(t)),U=e=>{var i;I(e),null===(i=P.current)||void 0===i||i.show()};return(0,N.jsxs)(j,{className:a,children:[!p()(i)&&(0,N.jsxs)(N.Fragment,{children:[(0,N.jsxs)(b,{children:[(0,N.jsx)(x.Z,{color:"black",fontWeight:500,children:i}),d&&(0,N.jsx)(x.Z,{color:"black",className:"mandatory",children:"*"})]}),(0,N.jsx)(y,{size:"small",children:`You can upload maximum ${n} pictures.`})]}),(0,N.jsxs)("div",{className:"imgaes-container",children:[q&&(0,N.jsxs)("div",{children:[(0,N.jsx)("input",{id:"file",disabled:c,type:l,multiple:o,accept:u,...Z,onInput:_,className:"input-file"}),(0,N.jsx)("label",{htmlFor:"file",className:"input-label",children:(0,N.jsx)("img",{src:h,alt:"Profile Picture",className:"w-24 h-24 rounded-full object-cover"})})]}),m()(t)&&t.length>0&&t.map((e=>(0,N.jsxs)("div",{className:"imgae-wrapper ",children:[(0,N.jsx)("img",{className:"image w-[7rem] aspect-auto border rounded-full object-cover",src:e.short_lived_url,alt:"imgaes",onClick:()=>U(e.short_lived_url)}),!c&&(0,N.jsx)("div",{className:"cross-icon-container",onClick:i=>{i.stopPropagation(),k(e.reference_id)},children:(0,N.jsx)(g.aM,{})})]},e.reference_id))),!m()(t)&&!s()(t)&&!p()(t)&&(0,N.jsxs)("div",{className:"imgae-wrapper",children:[(0,N.jsx)("img",{className:"images",src:t.short_lived_url,alt:"imgaes",onClick:()=>U(t.short_lived_url)}),!c&&(0,N.jsx)("div",{className:"cross-icon-container",onClick:e=>{e.stopPropagation(),k(t.reference_id)},children:(0,N.jsx)(g.aM,{})})]}),c&&(s()(t)||p()(t))&&(0,N.jsx)(x.Z,{children:"No Image Uploaded"})]}),A&&(0,N.jsx)(x.Z,{color:"red",size:"small",children:v}),(0,N.jsx)(f.Z,{ref:P,size:"large",title:"Image",showFooter:!1,showCloseIcon:!0,children:(0,N.jsx)(w,{children:(0,N.jsx)("img",{src:C,alt:"img"})})})]})},k=e=>{const{required:i=!1,maxUpload:a=1,multiple:l=!0,fileTypeRequired:t=!0,value:d,onChange:p,updateInfoInParent:u,...m}=e,[h,g]=(0,r.useState)(""),[x,f]=(0,r.useState)(!1),v=s()(u);(0,r.useEffect)((()=>{"function"===typeof u&&u({isLoading:x})}),[x]);return(0,N.jsxs)(N.Fragment,{children:[(0,N.jsx)(_,{required:i,multiple:l,maxUpload:a,value:d,errorMessage:h,onUpload:async e=>{var r;const c=s()(e.target.files)?[]:Array.from({length:null!==(r=e.target.files.length)&&void 0!==r?r:0},((e,i)=>i));let u=[];if(!s()(e.target.files)){const i=new FormData;c.forEach((async a=>{var r,l;const s=null!==(r=null===(l=e.target.files)||void 0===l?void 0:l[a])&&void 0!==r?r:"";i.append("file",s)})),t&&i.append("file_type","3"),e.target.value="",f(!0);const r=await n.h.postRequest("storage/upload_multiple_files",i,!0),{status:s,data:m}=r;s&&!o()(p)&&(u=m.response,l?p(o()(d)?u.slice(0,a):Array.isArray(d)?[...d,...u].slice(0,a):[d,...u].slice(0,a)):Array.isArray(d)||p(u.length>0?u[0]:{})),f(!1)}i&&(0===(null===d||void 0===d?void 0:d.length)?g("This field is required"):g(""))},handleDeleteImage:e=>{let i=l?[]:{};var a;l&&Array.isArray(d)&&(i=null!==(a=null===d||void 0===d?void 0:d.filter((i=>i.reference_id!==e)))&&void 0!==a?a:[]);o()(p)||p(i)},...m}),v&&(0,N.jsx)(c.aN,{showLoader:x})]})}}}]);
//# sourceMappingURL=724.9064de10.chunk.js.map