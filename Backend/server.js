require('dotenv').config();
const express = require('express');
const db = require('./adatbazis');
const path = require('path');            
const crypto = require('crypto');        
const cron = require('node-cron');       
const importok = require('./importok/futtato'); 
const felhasznalok = require('./felhasznalok');  
const ertekelesek = require('./ertekelesek');    
const tablak = require('./tablak');              
const jelszo = require('./jelszo');              
const profil = require('./profil');              
const bekuldes = require('./bekuldes');          
const ertesitesek = require('./ertesitesek');    
const { ertesites } = require('./ertesites');    
const elo = require('./elo');                    
const idojaras = require('./idojaras');          
const asszisztens = require('./asszisztens');

//szerver letrehozas
const app = express();
app.use(express.json());


const FRONTEND_MAPPA = path.join(__dirname, '..', 'frontend-react', 'dist');
app.use(express.static(FRONTEND_MAPPA));

//oldalak cimei
app.get(['/', /\.html$/], function (req, res) {
    res.sendFile(path.join(FRONTEND_MAPPA, 'index.html'), function (hiba) {
        if (hiba) {
            res.status(404).send('A frontend még nincs lefordítva. A frontend-react mappában futtasd: npm install, majd npm run build');
        }
    });
});

//felhasznalasi vegpontok
app.use(felhasznalok.router);
app.use(ertekelesek.router);
app.use(profil.router);
app.use(bekuldes.router);
app.use(ertesitesek.router);
app.use(elo.router);
app.use(idojaras.router);
app.use(asszisztens.router);



//API dokumentacio
app.get('/openapi.json', function (req, res) {
    res.sendFile(path.join(__dirname, 'docs', 'openapi.json'));
});
app.get('/api-docs', function (req, res) {
    res.sendFile(path.join(__dirname, 'docs', 'swagger.html'));
});

// =====================================================
// SEGÉDFÜGGVÉNYEK
// =====================================================


const { ESEMENY_SELECT_MIND, ESEMENY_SELECT } = require('./esemeny-sql');

//szűrő
function szurokHozzaadasa(sql, parameterek, query) {
    // műfajszűrő
    if (query.genre) {
        sql = sql + ' AND events.id IN (SELECT event_genres.event_id FROM event_genres ' +
                    'JOIN genres ON genres.id = event_genres.genre_id WHERE genres.slug = ?) ';
        parameterek.push(query.genre);
    }
    // Kerületszűrő
    if (query.district) {
        sql = sql + ' AND venues.district = ? ';
        parameterek.push(query.district);
    }
    return sql;
}


function hibaValasz(res, hiba) {
    console.error(hiba);
    res.status(500).json({ hiba: 'Szerver hiba: ' + hiba.message });
}

// =====================================================
// PUBLIKUS VÉGPONTOK (bárki hívhatja)
// =====================================================

app.get('/api/events', async function (req, res) {
    try {
        let sql = ESEMENY_SELECT;
        let parameterek = [];

        if (req.query.from) {
            sql = sql + ' AND events.starts_at >= ? ';
            parameterek.push(req.query.from);
        } else {
            sql = sql + ' AND events.starts_at >= NOW() ';
        }

        // Időszakvége
        if (req.query.to) {
            sql = sql + ' AND events.starts_at < ? ';
            parameterek.push(req.query.to);
        }

        sql = szurokHozzaadasa(sql, parameterek, req.query);
        sql = sql + ' ORDER BY events.starts_at';

        const [sorok] = await db.query(sql, parameterek);
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

app.get('/api/events/now', async function (req, res) {
    try {
        let sql = ESEMENY_SELECT + ' AND events.starts_at <= NOW() AND events.ends_at > NOW() ';
        let parameterek = [];
        sql = szurokHozzaadasa(sql, parameterek, req.query);
        sql = sql + ' ORDER BY events.starts_at';

        const [sorok] = await db.query(sql, parameterek);
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

app.get('/api/events/upcoming', async function (req, res) {
    try {
        // Hány nap? Ha nincs megadva, 7. A parseInt számmá alakítja a szöveget.
        let napok = parseInt(req.query.days);
        if (!napok) {
            napok = 7;
        }

        let sql = ESEMENY_SELECT + ' AND events.ends_at > NOW() AND events.starts_at < NOW() + INTERVAL ? DAY ';
        let parameterek = [napok];
        sql = szurokHozzaadasa(sql, parameterek, req.query);
        sql = sql + ' ORDER BY events.starts_at';

        const [sorok] = await db.query(sql, parameterek);
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/events/:id', async function (req, res) {
    try {
        const sql = ESEMENY_SELECT + ' AND events.id = ?';
        const [sorok] = await db.query(sql, [req.params.id]);

        if (sorok.length === 0) {
            return res.status(404).json({ hiba: 'Nincs ilyen esemény' });
        }
        res.json(sorok[0]);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/venues', async function (req, res) {
    try {
        const [sorok] = await db.query('SELECT * FROM venues ORDER BY name');
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/venues/:id', async function (req, res) {
    try {
        const [helyek] = await db.query('SELECT * FROM venues WHERE id = ?', [req.params.id]);
        if (helyek.length === 0) {
            return res.status(404).json({ hiba: 'Nincs ilyen hely' });
        }
        const hely = helyek[0];

        const sql = ESEMENY_SELECT + ' AND events.venue_id = ? AND events.ends_at > NOW() ORDER BY events.starts_at';
        const [esemenyek] = await db.query(sql, [req.params.id]);

        hely.events = esemenyek;

        const [ertekeles] = await db.query(
            'SELECT ROUND(AVG(reviews.rating), 1) AS atlag, COUNT(*) AS db FROM reviews ' +
            'JOIN events ON events.id = reviews.event_id WHERE events.venue_id = ?',
            [req.params.id]
        );
        hely.parti_ertekeles = ertekeles[0];
        res.json(hely);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/me/events', async function (req, res) {
    if (!req.user) {
        return res.status(401).json({ hiba: 'Ehhez be kell jelentkezned' });
    }
    try {
        const sql = ESEMENY_SELECT +
            ' AND events.id IN (SELECT event_id FROM attendances WHERE user_id = ?) ' +
            ' AND events.ends_at > NOW() ORDER BY events.starts_at';
        const [sorok] = await db.query(sql, [req.user.id]);
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/search', async function (req, res) {
    try {
        const kereses = (req.query.q || '').trim();
        if (kereses.length < 2) {
            return res.json({ esemenyek: [], helyek: [] });
        }
        const minta = '%' + kereses + '%';   

        const [esemenyek] = await db.query(
            ESEMENY_SELECT + ' AND events.ends_at > NOW() ' +
            'AND (events.title LIKE ? OR venues.name LIKE ? OR events.description LIKE ?) ' +
            'ORDER BY events.starts_at LIMIT 6',
            [minta, minta, minta]
        );
        const [helyek] = await db.query(
            'SELECT id, name, address, district, photo_url FROM venues WHERE name LIKE ? OR address LIKE ? ORDER BY name LIMIT 4',
            [minta, minta]
        );
        res.json({ esemenyek: esemenyek, helyek: helyek });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
    console.log('Szerver fut: http://localhost:' + PORT);
});