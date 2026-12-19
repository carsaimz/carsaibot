// Testa em lote os endpoints das novas APIs públicas dos comandos
const axios = require('axios');
const UA = { headers: { 'User-Agent': 'CarsaiBot/0.1.0', Accept: 'application/json, */*' }, timeout: 15000 };

const TESTES = [
    ['adviceslip', 'https://api.adviceslip.com/advice'],
    ['dummyjson-quotes', 'https://dummyjson.com/quotes/random'],
    ['chucknorris', 'https://api.chucknorris.io/jokes/random'],
    ['uselessfacts', 'https://uselessfacts.jsph.pl/api/v2/facts/random'],
    ['numbersapi', 'https://numbersapi.com/42/trivia?json'],
    ['catfact', 'https://catfact.ninja/fact'],
    ['dogapi', 'https://dogapi.dog/api/v2/facts'],
    ['opentdb', 'https://opentdb.com/api.php?amount=1&type=multiple'],
    ['wheretheiss', 'https://api.wheretheiss.at/v1/satellites/25544'],
    ['opennotify', 'http://api.open-notify.org/astros.json'],
    ['thespacedevs', 'https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=1&mode=list'],
    ['farmsense-lua', 'https://api.farmsense.net/v1/moonphases/?d=1734567890000'],
    ['sunrise', 'https://api.sunrise-sunset.org/json?lat=-25.96&lng=32.58&formatted=0'],
    ['themealdb', 'https://www.themealdb.com/api/json/v1/1/random.php'],
    ['thecocktaildb', 'https://www.thecocktaildb.com/api/json/v1/1/random.php'],
    ['jikan-manga', 'https://api.jikan.moe/v4/manga?q=naruto&limit=1'],
    ['jikan-char', 'https://api.jikan.moe/v4/characters?q=naruto&limit=1'],
    ['randomfox', 'https://randomfox.ca/floof/'],
    ['randomduk', 'https://random-d.uk/api/random'],
    ['github', 'https://api.github.com/users/torvalds'],
    ['viacep', 'https://viacep.com.br/ws/01001000/json/'],
    ['brasilapi-ddd', 'https://brasilapi.com.br/api/ddd/v1/11'],
    ['openmeteo-ar', 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-25.96&longitude=32.58&current=pm2_5,pm10,european_aqi,us_aqi'],
    ['frankfurter', 'https://api.frankfurter.app/latest?from=USD'],
    ['espn-futebol', 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard'],
    ['espn-nba', 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard'],
    ['disease.sh', 'https://disease.sh/v3/covid-19/countries/mozambique'],
    ['randomuser', 'https://randomuser.me/api/?inc=name,location,picture,dob,gender,nat'],
    ['dicebear-png', 'https://api.dicebear.com/9.x/adventurer/png?seed=carsai&size=512'],
    ['dicionario-aberto', 'https://api.dicionario-aberto.net/word/casa'],
    ['bible-helloao', 'https://bible.helloao.org/api/por_blj/JHN/3.json'],
];

(async () => {
    for (const [nome, url] of TESTES) {
        try {
            const r = await axios.get(url, { ...UA, responseType: 'arraybuffer' });
            const texto = Buffer.from(r.data).toString('utf8').slice(0, 120);
            let ok = 'OK';
            if (url.includes('dicebear') || url.includes('flagcdn')) ok = r.data.length > 500 ? 'OK img' : 'IMG pequena';
            console.log(`✅ ${nome} (${r.status}) ${ok} :: ${texto.replace(/\n/g, ' ').slice(0, 90)}`);
        } catch (e) {
            console.log(`❌ ${nome}: ${e.message.slice(0, 100)}`);
        }
    }
})();
