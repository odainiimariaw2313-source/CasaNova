# CasaNova Design

Prototip de magazin cu catalog MySQL și PHP. Paginile folosesc un singur fișier CSS (`style.css`) și unul JavaScript (`script.js`). Catalogul, căutarea, filtrele, paginarea și pagina produsului citesc datele prin `api/products.php`, folosind MySQLi orientat pe obiecte și interogări parametrizate.

## Instalare locală

Sunt necesare PHP 8.1 sau mai nou cu extensia **mysqli**, MySQL sau MariaDB, precum și clientul `mysql` sau `mariadb`. Creați o bază de date numită `casanova` și un utilizator dedicat cu permisiuni pentru aceasta. De exemplu, dintr-un cont administrativ MySQL, înlocuind parola înainte de rulare:

```sql
CREATE DATABASE casanova CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'casanova_app'@'127.0.0.1' IDENTIFIED BY 'ALEGE_O_PAROLA';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES ON casanova.* TO 'casanova_app'@'127.0.0.1';
```

Configurați variabilele de mediu în mediul serverului PHP. `DB_USER` și `DB_PASSWORD` sunt obligatorii (parola poate fi goală doar pentru un utilizator configurat astfel); `DB_HOST`, `DB_PORT` și `DB_NAME` sunt opționale și au valorile implicite `127.0.0.1`, `3306`, respectiv `casanova`. Nu salvați parolele în repository. Asigurați-vă că gazda din `CREATE USER` permite conexiuni de la serverul PHP.

**XAMPP/WAMP/Apache:** variabilele de mediu din terminal nu ajung la Apache; dacă pagina Produse rămâne goală sau afișează „Catalogul nu este disponibil”, copiați `database/config.example.php` ca `database/config.local.php` și completați datele bazei de date (fișierul este ignorat de Git; variabilele de mediu au prioritate). Detaliile erorii apar în jurnalul PHP.

Exemplu în Bash, de la rădăcina proiectului:

```sh
export DB_HOST=127.0.0.1 DB_PORT=3306 DB_NAME=casanova DB_USER=casanova_app
read -rs -p "Parola bazei de date: " DB_PASSWORD; echo
export DB_PASSWORD
mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p "$DB_NAME" < database/schema.sql
mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p "$DB_NAME" < database/seed.sql
php -S 127.0.0.1:8000
```

Deschideți `http://127.0.0.1:8000`. Nu folosiți `file://` sau un server exclusiv static: site-ul necesită PHP. `database/schema.sql` creează tabelele pentru produse și conturi; `database/seed.sql` adaugă tranzacțional 30 de produse demonstrative. Reimportarea nu suprascrie produsele deja importate sau editate. Pe o bază de date care conține deja produse, acestea rămân în catalog, astfel încât totalurile pot fi mai mari. Pentru funcționarea conturilor, utilizatorul bazei de date are nevoie de `SELECT`, `INSERT`, `UPDATE` și `DELETE`. Configurați variabilele de mediu și pentru Apache/PHP-FPM la publicare. Pentru diagnosticare, erorile bazei de date se înregistrează în jurnalul PHP, fără a fi afișate vizitatorilor.

**Actualizare pentru o bază de date existentă:** importați din nou `database/schema.sql` în aceeași bază de date (de exemplu din phpMyAdmin, selectând baza de date și apoi Import). Comenzile `CREATE TABLE IF NOT EXISTS` adaugă tabelele noi fără a șterge produsele sau a reimporta setul demonstrativ. Asigurați-vă că utilizatorul MySQL folosit de PHP are și permisiunea `DELETE`. Este necesar ca tabelul existent `products` să folosească InnoDB și `id INT UNSIGNED`, pentru cheile externe.

Catalogul afișează mai întâi produsele cu ID-uri mai mari (de regulă, cele adăugate recent); produsele mai vechi rămân accesibile în paginile următoare. Reimportarea nu schimbă ID-urile produselor existente.

Pagina produsului afișează descrierea din MySQL în secțiuni extensibile și până la patru produse similare din aceeași categorie, prioritizând același grup. Pentru cele 30 de produse din setul furnizat, `database/product-details.json` adaugă caracteristicile sursei, asociate prin `source_key`; actualizați acest fișier dacă modificați caracteristicile acestor produse. Alte produse afișează datele existente în catalog. Setul nu conține dimensiuni exacte, deci acestea nu sunt inventate.

Pentru verificarea API-ului, cu serverul pornit și catalogul demonstrativ importat, rulați `php tests/catalog.php http://127.0.0.1:8000`.

## Date demonstrative și imagini

Catalogul conține câte 10 produse în categoriile Living, Bucătărie și Decorațiuni. Deoarece setul de date nu conține obiecte de decor, categoria Decorațiuni folosește fotolii și mese decorative. Imaginile și atributele sunt selectate din `test/test-00000-of-00001.parquet` (setul `filnow/furniture-synthetic-dataset`, split `test`); numărul din numele fiecărei imagini reprezintă indexul rândului, începând de la zero. Imaginile selectate sunt stocate local în `assets/dataset`, deci nu necesită legături externe temporare.

Numele și prețurile sunt exemple, iar descrierile sunt bazate pe atributele setului de date; **nu sunt produse, prețuri, disponibilitate sau condiții comerciale reale**. Verificați drepturile de utilizare ale setului de date și înlocuiți informațiile demonstrative înainte de lansarea magazinului.

Vizitatorii își păstrează favoritele și coșul local în browser. După autentificare sau crearea unui cont în `cont.html`, acestea se adaugă la listele contului în MySQL (cantitățile se adună până la maximum 99), apoi se elimină din stocarea locală. Listele contului sunt disponibile și pe alte dispozitive. Parolele sunt stocate sub formă de hash, iar sesiunea folosește un cookie HttpOnly; în producție este obligatoriu HTTPS. Nu există încă recuperare parolă sau verificare email; adăugați-le și configurați protecții suplimentare împotriva abuzului înainte de lansarea publică. Formularul de contact, recenziile și comenzile rămân demonstrative; plățile nu sunt implementate. Restul imaginilor provin din machetele furnizate. Fonturile utilizează Google Fonts cu alternative locale. Iconițele Bootstrap Icons v1.11.3 sunt incluse local sub licența MIT din `assets/bootstrap-icons-LICENSE.txt`.
