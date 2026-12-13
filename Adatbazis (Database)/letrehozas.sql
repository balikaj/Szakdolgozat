-- =====================================================
-- Budapest Parti Radar: Adatbazis letrehozasa (MySQL)
-- Futtatas: phpMyAdmin > SQL ful > bemasol > inditas
-- vagy parancssorbol: mysql -u root -p < letrehozas.sql
-- =====================================================

-- 1. Adatbazis torlese ha mar letezik majd ujra letrehozzuk.
DROP DATABASE IF EXISTS parti_radar;
CREATE DATABASE parti_radar CHARACTER SET utf8mb4 COLLATE utf8mb4_hungarian_ci;
USE parti_radar;

-- 2. Helyek,szorakozohelyek
CREATE TABLE venues (
    id INT AUTO_INCREMENT PRIMARY KEY,              -- sajat azonosito, magatol novekszik
    name VARCHAR (150) NOT NULL,                    -- a hely neve
    address VARCHAR(255),                           -- teljes cim
    district INT,                                   -- keruletek szama (pl.: 7 = VII. kerulet)
    lat DECIMAL(9,6),                               -- szelesseg a terkephez
    lng DECIMAL(9,6),                               -- hosszusag a terkephez
    google_place_id VARCHAR(255) UNIQUE,            -- Google azonositoja, ez alapjan azonositunk
    opening_hours TEXT,                             -- nyitvatartas (szovegesen)
    rating DECIMAL(2,1),                            -- Google ertekeles, (pl.: 4.5)
    photo_url VARCHAR(1000),                        -- egy foto cime
    website VARCHAR(255),                           -- a hely weboldala
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP

);

-- 3. Zenei mufajok (pl.: techno, hiphop, rock stb...)
CREATE TABLE genres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,                  -- amit kiirunk: pl.: "Techno"
    slug VARCHAR(50) NOT NULL UNIQUE            -- amit a linkben hasznalunk: "techno"

);

-- 4. Esemenyek (bulik)
-- Egy sor = egy buli egy adott helyszinen, idopontban.
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,              
    venue_id INT NOT NULL,                          -- melyik helyen van az adott esemeny (venues.id)
    title VARCHAR(200) NOT NULL,                    -- az esemeny neve
    starts_at DATETIME NOT NULL,                    -- az esemeny kezdete 
    ends_at DATETIME,                               -- az esemeny vege
    price_huf INT,                                  -- belepo forintban, NULL = nem tudjuk az arat, 0 = ingyenes a belepes
    ticket_url VARCHAR(550),                        -- jegyvasarlas linkje
    description TEXT,                               -- leiras
    source VARCHAR(20) NOT NULL DEFAULT 'manual',   -- honnan jott: ai/ticketmaster/stb...
    external_id VARCHAR(150),                       -- a kulso rendszer azonositoja (pl.: ticketmaster,ai)
    verified BOOLEAN NOT NULL DEFAULT TRUE,         -- ellenorzott-e
    submitted_by INT NULL,                          -- ki kuldte be
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    -- idegen kulcs (FOREIGN KEY): az esemeny csak letezo helyhez tartozhat
    -- ha a helyet kitoroljuk, az esemenyhez tartozo adatok is torlodnek (CASCADE)
    FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE

);

-- Indexek: ezek gyorsitjak a gyakori keredeseket.
CREATE INDEX idx_events_starts_at ON events(starts_at);   -- "mi lesz a héten"
CREATE INDEX idx_events_venue     ON events(venue_id);    -- "mi lesz ezen a helyen"
CREATE INDEX idx_events_external  ON events(source, external_id); -- import duplikátum-keresés

-- 5. Esemeny es mufaj kapcsolotabla
-- Egy bulinak tobb mufaja is lehet, egy mufajhoz sok-sok buli tartozik
CREATE TABLE event_genres (
    event_id INT NOT NULL,
    genre_id INT NOT NULL,
    PRIMARY KEY (event_id, genre_id),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
);

-- 6. Import naplo: minden automatikus letoltes ide ir egy sort.
CREATE TABLE import_runs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    source VARCHAR(25) NOT NULL,            -- ticketmaster/ai
    started_at DATETIME NOT NULL,           -- kezdes
    finished_at DATETIME,                   -- befejezes
    inserted INT DEFAULT 0,                 -- hany uj sor jott letre
    updated INT DEFAULT 0,                  -- hany sort frissitett
    skipped INT DEFAULT 0,                  -- hany sort hagyott ki
    error TEXT                              -- hibauzenet


);

-- 7. Admin (belepeshez)
-- A jelszot SOHA nem taroljuk sima szovegkent, csak a "HASH"-et.
CREATE TABLE admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(55) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL

);

-- 8. Felhasznalok (a latogatok fiokjai)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(35) NOT NULL UNIQUE,       -- sajat neved az oldalon, amit masok is latnak
    email VARCHAR(255) NOT NULL UNIQUE,         -- egy e-mail cimmel csak egy fiokot lehet regisztralni
    password_hash VARCHAR(255) NOT NULL,        -- hash formaban, soha nem a sima jelszó
    bio           VARCHAR(160),                 -- rövid bemutatkozás a profilon
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. Bejelentkezesek 
-- Belepeskor kap a felhasznalo egy veletlen tokent.
-- A felhasznalo be van jelentkezve ameddig a token le nem jar.
CREATE TABLE sessions (
    token CHAR(64) PRIMARY KEY,
    user_id INT NOT NULL,
    expires_at DATETIME NOT NULL,               -- lejarat (belepes + 30 nap)
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE

);


-- 10. "Ott leszek" jelolesek (felhasznalo es esemeny)
-- Egy felhasznalo tobb bulira mehet, egy bulira tobben is mehetnek
CREATE TABLE attendances (
    user_id    INT NOT NULL,
    event_id   INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_id),               -- ugyanarra a bulira csak egyszer lehet jelentkezni
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);


-- 11. Ertekelesek 
-- Csak az ertekelhet, aki "Ott leszek"-et nyomott, es a buli/esemeny mar veget ert
-- (A backend ellenorzi), egy bulit/esemenyt egy esemenyt csak egyszer ertekelhet.
CREATE TABLE reviews (
    user_id    INT NOT NULL,
    event_id   INT NOT NULL,
    rating     TINYINT NOT NULL,                               -- 1-tol 5-os csillagig
    comment    VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_id),
    CHECK (rating BETWEEN 1 AND 5),
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);


-- 12. Kedvenc mufajok (felhasznalo es mufaj) - a profilhoz es az ajanlohoz.
CREATE TABLE user_genres (
    user_id  INT NOT NULL,
    genre_id INT NOT NULL,
    PRIMARY KEY (user_id, genre_id),
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
);


-- 13. Ertesitesek (a harang ikon a fejlecben)
CREATE TABLE notifications (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NOT NULL,                       -- kinek szol
    type       VARCHAR(30) NOT NULL,               -- pl. emlekezteto, bekuldes
    text       VARCHAR(255) NOT NULL,              -- ami megjelenik
    link       VARCHAR(255),                       -- hova vigyen kattintasra
    is_read    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);


-- 14. A bekuldott esemenyek es a bekuldo kapcsolata (az events tabla utan kell, mert a users kesobb jon letre)
ALTER TABLE events ADD FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL;