import { Link } from 'react-router-dom';
import { arKiirasa, idoKiirasa, mufajLista, mufajSzin } from '../seged';

export default function Kartya({esemeny}){
    const mufajok = mufajLista(esemeny)
    return(
        <Link className='kartya' to={'/esemeny.html?id=' + esemeny.id} 
        style={{'--mufaj-szin':mufajSzin(mufajok[0])}}>
        <div className="cim">{esemeny.title}</div>
        <div className="hely">{esemeny.venue_name}</div>
        <div className="ido">{esemeny.idoKiirasa(esemeny.start_at) + ' - ' + arKiirasa(esemeny.price_huf)}</div>
        
        {mufajok.map(function (p){
            return(
               <span key={p} className='cimke' style={{'--mufaj-szin': mufajSzin(p)}}>
                {p}
               </span>
            )
        })}


        </Link>
    )
}