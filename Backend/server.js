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
// PUBLIKUS VÉGPONTOK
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

// ajanlasok


app.get('/api/recommendations', async function (req,res) {
    try{
        const [esemenyek] = await db.query(
            ESEMENY_SELECT + ' AND events.ends_at > NOW() AND events.starts_at < NOW() + INTERVAL 7 DAY ORDER BY events.starts_at'
        );

        let kedvencek = []
        let sajat = []

        if(req.user) {
            const [k] = await db.query(
                'SELECT genres.name FROM user_genres JOIN genres ON genres.id = user_genres.genre_id WHERE user_genres.user_id = ?',
                [req.user.id]
            );
            kedvencek = k.map(function (sor) {return sor.name});
            if(kedvencek.length ===0){
                const [j] = await db.query(
                    'SELECT genres.name, COUNT(*) AS db FROM attendances ' +
                    'JOIN event_genres ON event_genres.event_id = attendances.event_id ' +
                    'JOIN genres ON genres.id = event_genres.genre_id ' +
                    'WHERE attendances.user_id = ? GROUP BY genres.id, genres.name ORDER BY db DESC',
                    [req.user.id]
                );
                kedvencek = j.map(function (sor) {return sor.name})
            }

            const [s] = await db.query('SELECT event_id FROM attendances WHERE user_id = ?', [req.user.id])
            sajat = s.map(function (sor) {return sor.event_id})
        }

        const most = Date.now()
        let pontozott = [];

        for (let i = 0; i < esemenyek.length; i++) {
            const e = esemenyek[i];
            if (sajat.includes(e.id)) {
                continue;
            }
            let pont = 0;
            let indok = '';

            const mufajok = e.genres ? e.genres.split(', ') : [];
            const egyezo = mufajok.filter(function (m) { return kedvencek.includes(m); });
            pont = pont + egyezo.length * 3;

            const letszam = Number(e.going_count) || 0;
            pont = pont + Math.min(letszam * 0.5, 3);

            const kezdes = new Date(e.starts_at.replace(' ', 'T')).getTime();
            if (kezdes - most < 48 * 60 * 60 * 1000) {
                pont = pont + 1;
            }

            if (egyezo.length > 0) {
                indok = '❤️ Szereted: ' + egyezo[0];
            } else if (letszam >= 3) {
                indok = '🔥 Népszerű';
            } else {
                indok = '✨ Hamarosan';
            }

            e.ajanlas_pont = pont;
            e.ajanlas_indok = indok;
            pontozott.push(e);
        }

        pontozott.sort(function (a, b) { return b.ajanlas_pont - a.ajanlas_pont; });
        res.json(pontozott.slice(0, 8));
    }
    catch (hiba) {
        hibaValasz(res, hiba);
    }
});

app.get('/api/genres', async function (req, res) {
    try {
        const [sorok] = await db.query('SELECT * FROM genres ORDER BY name');
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


// =====================================================
// ADMIN RÉSZ
// =====================================================


let tokenek = [];
const ADMIN_TOKEN_ORAK = 8;

app.post('/api/admin/login', async function (req, res) {
    try {
        const beirt = req.body.password || '';
        const [sorok] = await db.query('SELECT id, password_hash FROM admins WHERE username = ?', [req.body.username]);
        if (sorok.length === 0) {
            return res.status(401).json({ hiba: 'Hibás felhasználónév vagy jelszó' });
        }
        const admin = sorok[0];

        let jo = false;
        if (jelszo.regiFormatum(admin.password_hash)) {
            jo = jelszo.regiEllenorzes(beirt, admin.password_hash);
            if (jo) {
                await db.query('UPDATE admins SET password_hash = ? WHERE id = ?', [jelszo.hash(beirt), admin.id]);
            }
        } else {
            jo = jelszo.ellenorzes(beirt, admin.password_hash);
        }

        if (!jo) {
            return res.status(401).json({ hiba: 'Hibás felhasználónév vagy jelszó' });
        }

        
        const token = crypto.randomBytes(32).toString('hex');
        tokenek.push({ token: token, lejar: Date.now() + ADMIN_TOKEN_ORAK * 60 * 60 * 1000 });
        res.json({ token: token });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

//adminellenorzes
function adminEllenorzes(req, res, next) {
    const most = Date.now();
    tokenek = tokenek.filter(function (t) { return t.lejar > most; });

    const token = req.headers['x-admin-token'];
    const talalat = tokenek.find(function (t) { return t.token === token; });
    if (talalat) {
        next();
    } else {
        res.status(401).json({ hiba: 'Be kell jelentkezni' });
    }
}

//mufajmentes
async function mufajokMentese(esemenyId, mufajIdk) {
    await db.query('DELETE FROM event_genres WHERE event_id = ?', [esemenyId]);
    if (!mufajIdk) {
        return;
    }
    for (let i = 0; i < mufajIdk.length; i++) {
        await db.query('INSERT INTO event_genres (event_id, genre_id) VALUES (?, ?)', [esemenyId, mufajIdk[i]]);
    }
}

//admin event lekerdezes
app.get('/api/admin/events', adminEllenorzes, async function (req, res) {
    try {
        const sql = ESEMENY_SELECT_MIND + ' ORDER BY events.verified ASC, events.starts_at DESC LIMIT 200';
        const [sorok] = await db.query(sql);
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

//admin event hozzaadas
app.post('/api/admin/events', adminEllenorzes, async function (req, res) {
    try {
        const e = req.body;  

        if (!e.venue_id || !e.title || !e.starts_at) {
            return res.status(400).json({ hiba: 'A hely, a cím és a kezdés kötelező' });
        }

        const [eredmeny] = await db.query(
            'INSERT INTO events (venue_id, title, starts_at, ends_at, price_huf, ticket_url, description, source, verified) ' +
            'VALUES (?, ?, ?, IFNULL(?, DATE_ADD(?, INTERVAL 6 HOUR)), ?, ?, ?, \'manual\', TRUE)',
            [e.venue_id, e.title, e.starts_at, e.ends_at || null, e.starts_at, e.price_huf || null, e.ticket_url || null, e.description || null]
        );

        const ujId = eredmeny.insertId;
        await mufajokMentese(ujId, e.genres);

        res.status(201).json({ id: ujId });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

//admin esemeny modositas
app.put('/api/admin/events/:id', adminEllenorzes, async function (req, res) {
    try {
        const e = req.body;
        await db.query(
            'UPDATE events SET venue_id = ?, title = ?, starts_at = ?, ends_at = IFNULL(?, DATE_ADD(?, INTERVAL 6 HOUR)), ' +
            'price_huf = ?, ticket_url = ?, description = ? WHERE id = ?',
            [e.venue_id, e.title, e.starts_at, e.ends_at || null, e.starts_at, e.price_huf || null, e.ticket_url || null, e.description || null, req.params.id]
        );
        await mufajokMentese(req.params.id, e.genres);
        res.json({ ok: true });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

//admin event torles
app.delete('/api/admin/events/:id', adminEllenorzes, async function (req, res) {
    try {

        const [esemeny] = await db.query('SELECT title, submitted_by, verified FROM events WHERE id = ?', [req.params.id]);
        if (esemeny.length > 0 && esemeny[0].submitted_by && !esemeny[0].verified) {
            await ertesites(esemeny[0].submitted_by, 'bekuldes', '❌ A beküldött bulidat nem hagytuk jóvá: ' + esemeny[0].title, 'bekuldes.html');
        }
        await db.query('DELETE FROM events WHERE id = ?', [req.params.id]);
        res.json({ ok: true });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

//admine event verifikacio
app.patch('/api/admin/events/:id/verify', adminEllenorzes, async function (req, res) {
    try {
        await db.query('UPDATE events SET verified = TRUE WHERE id = ?', [req.params.id]);

        const [cim] = await db.query('SELECT title FROM events WHERE id = ?', [req.params.id]);
        if (cim.length > 0) {
            elo.hir('✨ Új buli: ' + cim[0].title, 'esemeny.html?id=' + req.params.id);
        }

        const [esemeny] = await db.query('SELECT title, submitted_by FROM events WHERE id = ?', [req.params.id]);
        if (esemeny.length > 0 && esemeny[0].submitted_by) {
            await ertesites(esemeny[0].submitted_by, 'bekuldes', '✅ Jóváhagytuk a bulidat: ' + esemeny[0].title, 'esemeny.html?id=' + req.params.id);
        }
        res.json({ ok: true });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.post('/api/admin/import/:source', adminEllenorzes, async function (req, res) {
    try {
        const eredmeny = await importok.futtat(req.params.source);
        res.json(eredmeny);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

app.get('/api/admin/imports', adminEllenorzes, async function (req, res) {
    try {
        const [sorok] = await db.query('SELECT * FROM import_runs ORDER BY id DESC LIMIT 20');
        res.json(sorok);
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});


app.get('/api/admin/stats', adminEllenorzes, async function (req, res) {
    try {
        const [szamok] = await db.query(
            'SELECT (SELECT COUNT(*) FROM users) AS felhasznalok, ' +
            '       (SELECT COUNT(*) FROM events WHERE ends_at > NOW()) AS kozelgo_esemenyek, ' +
            '       (SELECT COUNT(*) FROM attendances) AS jelentkezesek, ' +
            '       (SELECT COUNT(*) FROM venues) AS helyek, ' +
            '       (SELECT COUNT(*) FROM reviews) AS ertekelesek, ' +
            '       (SELECT ROUND(AVG(rating), 1) FROM reviews) AS atlag_ertekeles'
        );

        const [mufajok] = await db.query(
            'SELECT genres.name, COUNT(DISTINCT event_genres.event_id) AS esemenyek, COUNT(attendances.user_id) AS jelentkezok ' +
            'FROM genres ' +
            'LEFT JOIN event_genres ON event_genres.genre_id = genres.id ' +
            'LEFT JOIN attendances ON attendances.event_id = event_genres.event_id ' +
            'GROUP BY genres.id, genres.name ORDER BY jelentkezok DESC, esemenyek DESC'
        );

        const [keruletek] = await db.query(
            'SELECT venues.district, COUNT(events.id) AS esemenyek FROM venues ' +
            'JOIN events ON events.venue_id = venues.id ' +
            'WHERE venues.district IS NOT NULL GROUP BY venues.district ORDER BY venues.district'
        );

        const [napok] = await db.query(
            'SELECT DAYOFWEEK(starts_at) AS nap, COUNT(*) AS esemenyek FROM events GROUP BY DAYOFWEEK(starts_at)'
        );

        const [regisztraciok] = await db.query(
            'SELECT DATE(created_at) AS nap, COUNT(*) AS db FROM users ' +
            'WHERE created_at >= CURDATE() - INTERVAL 13 DAY GROUP BY DATE(created_at) ORDER BY nap'
        );

        const [top] = await db.query(
            'SELECT events.title, venues.name AS venue_name, COUNT(attendances.user_id) AS jelentkezok ' +
            'FROM events JOIN venues ON venues.id = events.venue_id ' +
            'LEFT JOIN attendances ON attendances.event_id = events.id ' +
            'WHERE events.ends_at > NOW() ' +
            'GROUP BY events.id, events.title, venues.name ORDER BY jelentkezok DESC, events.starts_at LIMIT 5'
        );

        res.json({
            szamok: szamok[0],
            mufajok: mufajok,
            keruletek: keruletek,
            napok: napok,
            regisztraciok: regisztraciok,
            top: top
        });
    } catch (hiba) {
        hibaValasz(res, hiba);
    }
});

function idozitesekBeallitasa() {

    cron.schedule('0 6 * * *', async function () {
        console.log('Napi import indul...');
        await importok.futtat('ticketmaster');
        await importok.futtat('ai');
    }, { timezone: 'Europe/Budapest' });

    cron.schedule('0 5 * * 1', async function () {
        console.log('Heti Places import indul...');
        await importok.futtat('places');
    }, { timezone: 'Europe/Budapest' });

}


const port = process.env.PORT || 3000;

if (require.main === module) {
    tablak.tablakLetrehozasa()
        .then(function () {
            idozitesekBeallitasa();
            app.listen(port, function () {
                console.log('A szerver fut: http://localhost:' + port);
                console.log('API dokumentáció: http://localhost:' + port + '/api-docs');
            });
        })
        .catch(function (hiba) {
            console.error('Nem sikerült előkészíteni az adatbázist. Fut a MySQL?', hiba.message);
            process.exit(1);
        });
}

module.exports = app