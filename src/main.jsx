import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";
import { loadCatalogPrices, priceStatusMessage, priceLoadingMessage } from "./lib/priceSync";
import { CartProvider } from "./context/CartContext";
import { LanguageProvider } from "./context/LanguageContext";
import "./index.css";

const element=document.getElementById("root");
const root=ReactDOM.createRoot(element);
// Preserve build-time HTML until React takes over; load independent resources concurrently.
if(!element.hasChildNodes())root.render(<div role="status" style={{padding:"24px",textAlign:"center"}}>Alsama Tours · Loading…</div>);
const prices=loadCatalogPrices();
const application=import("./App");
function PriceNotice(){
 const location=useLocation();
 const [status,setStatus]=useState("loading");
 useEffect(()=>{let active=true;prices.then(live=>{if(active)setStatus(live?"ready":"unavailable")});return()=>{active=false}},[]);
 const lang=location.pathname.split("/")[1];
 if(status==="ready")return null;
 return <div data-price-status={status} role="status" style={{background:"#fff4dc",color:"#624514",padding:"10px 20px",textAlign:"center"}}>{status==="loading"?priceLoadingMessage(lang):priceStatusMessage(lang)}</div>;
}
application.then(({App})=>{
 root.render(<React.StrictMode>
  <BrowserRouter basename={import.meta.env.BASE_URL} future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
   <LanguageProvider><CartProvider><PriceNotice/><App/></CartProvider></LanguageProvider>
  </BrowserRouter>
 </React.StrictMode>);
}).catch(err=>{console.error(err);if(!element.querySelector("main"))root.render(<div role="alert" style={{padding:24}}>Alsama Tours · Unable to load. <button onClick={()=>location.reload()}>Reload</button></div>)});
