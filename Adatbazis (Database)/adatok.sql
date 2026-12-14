-- =====================================================
-- Budapest Parti Radar: MINTAADATOK
-- A schema.sql UTAN kell lefuttatni.
-- A datumok a MAI naphoz kepest szamolodnak, igy a demo mindig friss.
-- =====================================================


-- 1. Mufajok
INSERT INTO genres (name, slug) VALUES
('Techno',  'techno'),   -- id = 1
('House',   'house'),    -- id = 2
('Hiphop',  'hiphop'),   -- id = 3
('Rock',    'rock'),     -- id = 4
('Vegyes',  'vegyes'),   -- id = 5
('Élő zene','elo-zene'); -- id = 6


-- 2. Helyek
--    A koordinatak es cimek kozelitoek, a Google Places import felulirja oket
--    (nev alapjan megtalalja es kitolti a google_place_id-t).
--    FELADAT: bovitsetek legalabb 30 helyre!
INSERT INTO venues (name, address, district, lat, lng, website) VALUES
('Szimpla Kert',     'Budapest, Kazinczy u. 14.',        7, 47.496900, 19.063400, 'https://szimpla.hu'),       -- id = 1
('Instant-Fogas',    'Budapest, Akácfa u. 49-51.',       7, 47.500300, 19.064500, 'https://instant-fogas.com'),-- id = 2
('Akvárium Klub',    'Budapest, Erzsébet tér 12.',       5, 47.498500, 19.053500, 'https://akvariumklub.hu'),  -- id = 3
('A38 Hajó',         'Budapest, Petőfi híd budai hídfő',11, 47.476400, 19.062400, 'https://a38.hu'),           -- id = 4
('Budapest Park',    'Budapest, Soroksári út 60.',       9, 47.469100, 19.077300, 'https://budapestpark.hu'),  -- id = 5
('Dürer Kert',       'Budapest, Öböl u. 1.',            11, 47.465500, 19.059000, 'https://durerkert.com'),    -- id = 6
('Corvin Club',      'Budapest, Blaha Lujza tér 1.',     8, 47.496300, 19.070600, NULL),                       -- id = 7
('Doboz',            'Budapest, Klauzál u. 10.',         7, 47.499000, 19.062700, NULL),                       -- id = 8
('Ötkert',           'Budapest, Zrínyi u. 4.',           5, 47.499900, 19.048700, NULL),                       -- id = 9
('Anker''t',         'Budapest, Paulay Ede u. 33.',      6, 47.501400, 19.060200, NULL);                       -- id = 10
-- Megjegyzes: az Anker't neveben az aposztrofot duplan kell irni ('').


-- 3. ESEMENYEK
--    TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '22:00:00') = holnaputan este 10 ora
--    FELADAT: bovitsetek legalabb 60 esemenyre!
INSERT INTO events (venue_id, title, starts_at, ends_at, price_huf, ticket_url, description, source, verified) VALUES

-- Ez az esemeny MOST megy (1 oraja kezdodott, meg 4 orat tart), hogy a "Most megy" nezet barmikor tesztelheto legyen.
(1, 'Teszt buli: most megy',        NOW() - INTERVAL 1 HOUR, NOW() + INTERVAL 4 HOUR, 0, NULL, 'Tesztesemény a fejlesztéshez.', 'manual', TRUE),   -- id = 1

(2, 'Fogas Friday: House Night',    TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '23:00:00'), TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '05:00:00'), 3000, NULL, 'House és disco egész éjjel.', 'manual', TRUE), -- id = 2
(3, 'Akvárium Techno Session',      TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '23:00:00'), TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '06:00:00'), 4500, NULL, 'Hazai és külföldi techno DJ-k.', 'manual', TRUE), -- id = 3
(4, 'A38: Indie Rock Est',          TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '20:00:00'), TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '01:00:00'), 3500, NULL, 'Három zenekar a hajón.', 'manual', TRUE), -- id = 4
(6, 'Dürer Hiphop Block Party',     TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '22:00:00'), TIMESTAMP(CURDATE() + INTERVAL 4 DAY, '04:00:00'), 2500, NULL, 'Hiphop, trap, freestyle.', 'manual', TRUE), -- id = 5
(8, 'Doboz Retro Party',            TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '22:00:00'), TIMESTAMP(CURDATE() + INTERVAL 4 DAY, '04:00:00'), 2000, NULL, '80-as, 90-es, 2000-es slágerek.', 'manual', TRUE), -- id = 6
(7, 'Corvin Tetőbuli',              TIMESTAMP(CURDATE() + INTERVAL 4 DAY, '22:00:00'), TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '05:00:00'), 3000, NULL, 'House és techno a tetőn.', 'manual', TRUE), -- id = 7
(5, 'Budapest Park Koncert',        TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '19:00:00'), TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '23:30:00'), 9900, 'https://budapestpark.hu', 'Szabadtéri koncert.', 'manual', TRUE), -- id = 8

-- Ez egy "ai" forrasu, meg NEM ellenorzott esemeny, hogy az admin jovahagyast ki lehessen probalni.
(9, 'Ötkert Szombat Esti Mix',      TIMESTAMP(CURDATE() + INTERVAL 5 DAY, '23:00:00'), TIMESTAMP(CURDATE() + INTERVAL 6 DAY, '05:00:00'), NULL, NULL, 'A webről összeszedett esemény, ellenőrizni kell.', 'ai', FALSE); -- id = 9


-- 4. Melyik esemenynek mi a mufaja (event_id, genre_id)
INSERT INTO event_genres (event_id, genre_id) VALUES
(1, 5),         -- Teszt buli: Vegyes
(2, 2),         -- Fogas: House
(3, 1),         -- Akvarium: Techno
(4, 4), (4, 6), -- A38: Rock + Elo zene
(5, 3),         -- Durer: Hiphop
(6, 5),         -- Doboz: Vegyes
(7, 1), (7, 2), -- Corvin: Techno + House
(8, 6),         -- Budapest Park: Elo zene
(9, 5);         -- Otkert: Vegyes


-- 5. Admin felhasznalo
--    Felhasznalonev: admin   Jelszo: admin123
INSERT INTO admins (username, password_hash) VALUES
('admin', SHA2('admin123', 256));


-- 6. Mar lezajlott buli (hogy az ertekeleseket ki lehessen probalni)
INSERT INTO events (venue_id, title, starts_at, ends_at, price_huf, description, source, verified) VALUES
(1, 'Szimpla Múlt Heti Kerti Buli', TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '21:00:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '03:00:00'), 0, 'Ez már lement, értékelhető.', 'manual', TRUE); -- id = 10
INSERT INTO event_genres (event_id, genre_id) VALUES (10, 5);


-- 7. Demo felhasznalok
--    Mindegyik jelszava: demo1234   (scrypt hash "so:hash" formaban, a backend/jelszo.js-sel keszult)
INSERT INTO users (username, email, password_hash) VALUES
('anna',   'anna@pelda.hu',   '3cb622eca183204af4b3178fa1ae601d:2f048182ba9ee505d2b4d97353a015759e630db064f103dd5d0f93d3e0e4fd7e2289961570500cfc367da40736a296148ae8edf434c8c006a7ecba585e177671'),   -- id = 1
('bence',  'bence@pelda.hu',  '92ea171d827993acaa17c74d1c3e9aa4:457808c304f0657744e5a9abe1cfad69bf7e1d85531bf0c383175291941d5087c86f7bbcc546a20160661ad6665f7a04797fc379f4b8ac92e3060174814ac6b5'),   -- id = 2
('csilla', 'csilla@pelda.hu', 'b9b7f07f47f4540f5c14fcfe73379c19:aa9c1c7a5da909e0a77a22880222651b05d36f782cb5c31989e29559039ca5e4573154e9c15f663a94e419e2c2758284a69ac8e6ceb7434f922b2fbc98cbae23'),   -- id = 3
('dani',   'dani@pelda.hu',   '017943f6dc209cca737072bb7419d15b:039ea09f72590408edc45a041f968eb1ebde10eb9de4abb77161c0ca266d4cd3a8f7c7e19ef618a8f7bcafffd3f13febc53cafa94ba6fe997fa4d047c33ded83');   -- id = 4


-- 8. Ki hova megy ("Ott leszek")
INSERT INTO attendances (user_id, event_id) VALUES
(1, 3), (2, 3), (3, 3),     -- Akvarium: 3 ember, ez "Nepszeru" lesz
(1, 5), (4, 5),             -- Durer Hiphop
(2, 7),                     -- Corvin Tetobuli
(1, 10), (2, 10), (3, 10);  -- a lezajlott buli


-- 9. Ertekelesek a lezajlott bulira
INSERT INTO reviews (user_id, event_id, rating, comment) VALUES
(1, 10, 5, 'Nagyon jó hangulat, a DJ odatette magát!'),
(2, 10, 4, 'Jó volt, csak sokan voltak a pultnál.');


-- 10. Bemutatkozas es a kedvenc mufajok (a profilhoz es a "Neked ajanljuk" savhoz)
UPDATE users SET bio = 'Techno és house, minden hétvégén. A Dürerben mindig ott vagyok.' WHERE id = 1;
UPDATE users SET bio = 'Inkább élő zene, de egy jó retro buliért bármikor kimozdulok.' WHERE id = 2;
INSERT INTO user_genres (user_id, genre_id) VALUES
(1, 1), (1, 2),     -- anna: Techno, House
(2, 4), (2, 6),     -- bence: Rock, Elo zene
(3, 3);             -- csilla: Hiphop