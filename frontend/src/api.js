export async function Keres(cim) {
    let valasz;
    try {
        valasz = await fetch(cim)
        
    } catch (error) {
     throw new Error('A szerver nem elerheto')   
    }
    if(!valasz.ok){
        throw new Error('Szerver hiba')
    }

    return valasz.json();
    
}