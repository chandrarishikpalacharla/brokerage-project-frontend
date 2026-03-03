import { useEffect, useState } from 'react';
import MobileApp from './MobileApp/MobileApp';
import DesktopApp from './DesktopApp/DesktopApp';

function App() {
  const [isMobile,setIsMobile]=useState(window.innerWidth<768);
  useEffect(()=>{
    const handleSize=()=>{
      setIsMobile(window.innerWidth<768);
    }
    window.addEventListener("resize",handleSize);
    return ()=>{
      window.removeEventListener("resize",handleSize);
    }
    
  },[])
  return isMobile?<MobileApp/>:<DesktopApp/>
}

export default App;
