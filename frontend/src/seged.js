export const API = 'http://localhost:3000';

const NAPOK = ['Vasárnap','Hétfő','Kedd','Szerda','Csütörtök','Péntek','Szombat']

const MUFAJ_SZINEK = {
    'Techno' : '#7c4dff',
    'House' : '#22d3ee',
    'Hiphop' : '#ffb020',
    'Rock' : 'ff4d4d',
    'Vegyes' : '#ff2e88',
    'Élő zene' : '#3ddc84'
}

export function ketJegy(szam){
    return String(szam).padStart(2,'0');
}

export function datumbol(szoveg){
    return new Date(szoveg.replace(' ','T'))
}

export function idoKiirasa(szoveg){
    const d = datumbol(szoveg)
    return NAPOK[d.getDay()] + ' ' + ketJegy(d.getHours()) + ':' + ketJegy(d.getMinutes())
}

export function arKiirasa(ar){
    if(ar === null){
        return 'Nincs adat'
    }
    if(ar === 0){
        return 'Ingyenes'
    }
    return ar + 'Ft'
}

export function mufajSzin(nev){
    return MUFAJ_SZINEK[nev] || '#FF2e88'
}

export function mufajLista(esemeny){
    if(!esemeny.genres){
        return []
    }
    return esemeny.genres.split(',')
}