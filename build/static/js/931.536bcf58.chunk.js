"use strict";(self.webpackChunktrishul=self.webpackChunktrishul||[]).push([[931],{4931:(e,t,i)=>{i.r(t),i.d(t,{default:()=>F});var a=i(2791),r=i(7689),o=i(2854),l=i.n(o),n=i(6364),s=i.n(n),c=i(1081);const p=i.p+"static/media/darzeeLogoWhite.087551ee2a50a6c9cd354304b757220b.svg";var d=i(3352),u=i(5308);var h=i(8744),m=i(1909),x=i(4330);const v=[{label:"Dashboard",value:"dashboard",icon:d.QG,path:"/dashboard",visible:!0,active:!0,children:[]},{label:"Orders",value:"order",icon:d.aA,path:"/orders-list",activePathList:["orders","orders-list","select-customer","select-outfit"],visible:!0,active:!1,children:[]},{label:"Manage Portfolio",value:"managePortfolio",icon:d.p$,path:"/manage-portfolio",visible:!1,active:!1,children:[]},{label:"Customer List",value:"customerList",icon:d.Oq,path:"/customers",visible:!0,active:!1,children:[]},{label:"Help Center",value:"helpCenter",icon:h.CUu,path:"",link:"https://www.darzeeapp.com/help-center?utm_source=webapp&utm_medium=InApp&utm_campaign=InApp&utm_id=webapp",visible:!0,active:!1,children:[]},{label:"VIP Customer Support",value:"vipCustomerSupport",icon:m.I2N,path:"",link:"https://www.facebook.com/groups/149964064327400?utm_source=webapp&utm_medium=InApp&utm_campaign=InApp&utm_id=webapp",visible:!0,active:!1,children:[]},{label:"FAQs",value:"faqs",icon:x.h7e,path:"",link:"https://www.darzeeapp.com/faq?utm_source=webapp&utm_medium=InApp&utm_campaign=InApp&utm_id=webapp",visible:!0,active:!1,children:[]},{label:"Privacy Policy",value:"privacyPolicy",icon:m.CJb,path:"",link:"https://www.darzeeapp.com/privacy-policy?utm_source=webapp&utm_medium=InApp&utm_campaign=InApp&utm_id=webapp",visible:!0,active:!1,children:[]}];var b=i(8462);const g=b.ZP.div`
  width: 230px;
  background-color: var(--color-black);
  display: flex;
  flex-direction: column;
  /* position: fixed; */
  height: 100vh;
`,f=b.ZP.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 0.2;
  padding: 16px 60px 16px 30px;

  .img-container {
    cursor: pointer;
  }
`,w=b.ZP.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24px;
`,j=b.ZP.div`
  display: flex;
  gap: 12px;
  padding: 5px 40px;
  cursor: pointer;

  ${e=>{let{isActive:t=!1}=e;return t?"background-color: rgba(255, 255, 255, 0.21);":""}}
`,k=b.ZP.div`
  width: 24px;
  height: 24px;
`,y=b.ZP.div`
  display: flex;
  flex: 0.2;
  gap: 12px;
  padding: 5px 40px;
  cursor: pointer;
`;var _=i(184);const I=()=>{const e=(0,r.s0)(),t=(0,r.TH)(),i=e=>{for(const i of e){if(s()(i))return!1;if(t.pathname.includes(i))return!0}return!1};return(0,_.jsxs)(g,{children:[(0,_.jsx)(f,{children:(0,_.jsx)("img",{onClick:()=>e("/dashboard"),src:p,alt:"Darzee Logo",className:"img-container"})}),(0,_.jsx)(w,{children:v.filter((e=>e.visible)).map((t=>{var a;return(0,_.jsxs)(j,{isActive:i(null!==(a=t.activePathList)&&void 0!==a?a:[t.path]),onClick:()=>{s()(t.link)?e(t.path):window.open(t.link,"_blank")},children:[(0,_.jsx)(k,{children:(0,_.jsx)(t.icon,{color:"var(--color-white)",size:24})}),(0,_.jsx)(c.xv,{color:"white",children:t.label})]},t.value)}))}),(0,_.jsxs)(y,{onClick:()=>{(0,u.IV)("token",""),window.localStorage.clear(),e("/login")},children:[(0,_.jsx)(k,{children:(0,_.jsx)(d.R0,{})}),(0,_.jsx)(c.xv,{color:"white",children:"Logout"})]})]})};var P=i(9434),A=i(2187),C=i(789),S=i(1865);const z=b.ZP.div`
  height: 60px;
  width: inherit;
  /* position: fixed; */
  border-bottom: 1px solid rgba(50, 50, 50, 0.15);
  background-color: var(--color-white);
  padding: 12px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* z-index: 100; */

  .title-container {
    display: flex;
    gap: 12px;
    align-items: baseline;
  }
`,q=b.ZP.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`,T=b.ZP.div`
  img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }
`,L=()=>{const e=(0,r.TH)(),t=(0,r.s0)(),{pathname:i,search:o}=e,{commonDataReducer:n}=(0,P.v9)((e=>e)),{enableHeaderBackButton:s}=n.headerData,[p,d]=(0,a.useState)(!1),[h,m]=(0,a.useState)(null);(0,a.useEffect)((()=>{(async()=>{const e=(0,u.Fz)("boutique_id");if(l()(e))(0,c.Vy)("info","Boutique Not Exist","boutique-not-exists");else{d(!0);try{const t=await S.h.getRequest(`boutique/${e}`),{status:i,data:a}=t;i&&m(l()(a)?null:a)}catch(t){t instanceof Error&&(0,c.Vy)("error","Failed to fetch boutique data","error-boutique-data")}d(!1)}})()}),[]);const x=()=>C.u$.filter((e=>{const t=i.split("/")[1];return!!e.path.includes(t)})),v=(0,a.useMemo)((()=>{const e=x();if(e.length>0){var t;const i=null!==(t=new URLSearchParams(o.substring(1)).get("formType"))&&void 0!==t?t:"";return l()(e[0].formType)||l()(e[0].formType[i])?e[0].label:e[0].formType[i]}return""}),[i,o]),b=x(),g=b.length>0&&b[0].showBackIcon;return(0,_.jsxs)(z,{children:[(0,_.jsxs)("div",{className:"title-container",children:[g&&(0,_.jsx)(c.a1,{onClick:()=>{s&&t(-1)},children:(0,_.jsx)(A.$Ku,{id:"header-back-icon"})}),(0,_.jsx)(c.xv,{size:"xl",fontWeight:700,children:v})]}),!p&&(0,_.jsxs)(q,{className:" cursor-pointer",onClick:()=>t("/editprofile"),children:[(0,_.jsx)(T,{children:(0,_.jsx)("img",{src:null===h||void 0===h?void 0:h.admin_tailor_profile_pic_url,alt:"profile-pic"})}),(0,_.jsx)(c.xv,{fontWeight:600,children:null===h||void 0===h?void 0:h.admin_tailor_name})]})]})};var Z=i(5261);const F=e=>{let{Content:t,sidebarRequired:i=!0}=e;const o=(0,r.s0)(),[n,s]=(0,a.useState)((()=>{const e="true"===localStorage.getItem("isAuthenticated"),t=(0,u.Fz)("userToken")||(0,u.Fz)("token");return e&&!l()(t)&&""!==t})),[p,d]=(0,a.useState)(!0);(0,a.useEffect)((()=>{const e="true"===localStorage.getItem("isAuthenticated"),t=(0,u.Fz)("userToken")||(0,u.Fz)("token");e&&!l()(t)&&""!==t?s(!0):h(),d(!1)}),[]);const h=()=>{s(!1),localStorage.removeItem("isAuthenticated"),localStorage.removeItem("userToken"),localStorage.removeItem("token"),localStorage.removeItem("refreshToken"),o("/")};return p?(0,_.jsx)(c.aN,{showLoader:p}):n?(0,_.jsx)(Z.sI,{sidebarRequired:i,children:i?(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(I,{}),(0,_.jsxs)(Z.f2,{children:[(0,_.jsx)(L,{}),(0,_.jsx)(Z.OO,{children:(0,_.jsx)(t,{})})]})]}):(0,_.jsx)(Z.OO,{hasHeader:!0,children:(0,_.jsx)(t,{})})}):(o("/"),null)}}}]);
//# sourceMappingURL=931.536bcf58.chunk.js.map