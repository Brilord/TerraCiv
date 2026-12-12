import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import '../../style.css';
class ErrorBoundary extends React.Component{constructor(props){super(props);this.state={error:null}}static getDerivedStateFromError(error){return {error}}render(){return this.state.error?<main style={{display:'block',padding:24}}><h2>TerraCiv could not start</h2><p>{String(this.state.error)}</p><button onClick={()=>location.reload()}>Reload app</button></main>:this.props.children}}
createRoot(document.getElementById('root')).render(<ErrorBoundary><App/></ErrorBoundary>);
if(import.meta.env.PROD&&'serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(console.warn));}