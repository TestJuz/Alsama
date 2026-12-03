import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { loadCatalogPrices, priceStatusMessage } from "./lib/priceSync";
import { CartProvider } from "./context/CartContext";
import { LanguageProvider } from "./context/LanguageContext";
import "./index.css";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<div role="status" style={{padding:"24px",textAlign:"center"}}>Alsama Tours · Loading…</div>);
async function start(){
 const live=await loadCatalogPrices();
 const { App }=await import("./App");
 const lang=location.pathname.split("/")[1];
 root.render(
  <React.StrictMode>
    {!live&&<div role="status" style={{background:"#fff4dc",color:"#624514",padding:"10px 20px",textAlign:"center"}}>{priceStatusMessage(lang)}</div>}
    <BrowserRouter basename={import.meta.env.BASE_URL} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
 );
}
start().catch(err=>{console.error(err);root.render(<div role="alert" style={{padding:24}}>Alsama Tours · Unable to load. <button onClick={()=>location.reload()}>Reload</button></div>);});
