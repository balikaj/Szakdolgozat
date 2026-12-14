-- =====================================================
-- Budapest Parti Radar: REGI TABLAK TORLESE (egyszeri takaritas)
-- Ha a te adatbazisodban meg megvannak a kivett funkciok tablai
-- (baratok, hozzaszolasok, csapatok, reakciok, telefonos ertesitesek),
-- ezzel torolheted oket. A tobbi adat (helyek, bulik, felhasznalok, jelentkezesek,
-- ertekelesek, ertesitesek, profilok) megmarad.
-- Futtatas: phpMyAdmin > parti_radar adatbazis > SQL ful > bemasol > Inditas
-- FIGYELEM: a torolt tablak tartalma nem hozhato vissza.
-- =====================================================

USE parti_radar;

-- A csapat tablak egymasra hivatkoznak, ezert ebben a sorrendben toroljuk oket
DROP TABLE IF EXISTS crew_votes;
DROP TABLE IF EXISTS crew_options;
DROP TABLE IF EXISTS crew_members;
DROP TABLE IF EXISTS crews;

DROP TABLE IF EXISTS reactions;            -- hangulatmero
DROP TABLE IF EXISTS comments;             -- hozzaszolasok
DROP TABLE IF EXISTS friendships;          -- baratok
DROP TABLE IF EXISTS push_subscriptions;   -- telefonos ertesitesek
DROP TABLE IF EXISTS settings;             -- a telefonos ertesitesek kulcsai

-- A mar nem hasznalt ertesites tipusok (baratkeres, barat jon, csapat)
DELETE FROM notifications WHERE type IN ('barat_keres', 'barat_elfogadta', 'barat_megy