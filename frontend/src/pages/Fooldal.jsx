import { useEffect, useState } from 'react';
import Fejlec from '../components/Fejlec';
import Kartya from '../components/Kartya';
import { Keres } from '../api';
import { API } from '../seged';

export default function Fooldal(){
    const [esemenyek,setEsemenyek] = useState([])
    const [tolt,setTolt] = useState(true)
    const [hiba,setHiba] = useState()
    useEffect(function () {
        async function betoltes() {
            try {
                const data = await Keres(API + '/api/events/upcoming?days=7')
                setEsemenyek(data)
                
            } catch (error) {
                setHiba(error.message)
            }
            setTolt(false)
        }
        betoltes()
    },[])

    function lista(){
        if(tolt){
           return <p className="ures">Betöltés</p>
        }
        if(hiba){
            return <p className="ures">{hiba}</p>
        }
        if(esemenyek.length === 0){
            return <p>Ezen a heten nincs buli</p>
        }
        return esemenyek.map(function (p) {
            return <Kartya key={p.id} esemeny={p} />
        })
    }

     return(
         <>
        <Fejlec />
        <main>
        <h2>Ezen a héten</h2>
        <div className="lista">{lista()}</div>
        </main>
        </>
    )
}