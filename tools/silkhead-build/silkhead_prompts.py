"""silkhead_prompts - a small built-in set of varied prompts (chat, code, JSON, maths, tool calls, SQL/config) in several languages.
All prompts are generated from templates written for this project (MIT), no third-party text. build() interleaves the categories so that
any prefix of the list is already varied."""
import random

TOPICS = {  # 10 topics per language
 "en": ["the ocean", "bread baking", "electric cars", "the history of Rome", "learning to swim", "volcanoes", "public libraries", "a rainy day", "chess", "recycling"],
 "fr": ["l'océan", "la fabrication du pain", "les voitures électriques", "l'histoire de Rome", "apprendre à nager", "les volcans", "les bibliothèques", "un jour de pluie", "les échecs", "le recyclage"],
 "de": ["das Meer", "das Brotbacken", "Elektroautos", "die Geschichte Roms", "Schwimmen lernen", "Vulkane", "öffentliche Bibliotheken", "ein Regentag", "Schach", "Recycling"],
 "es": ["el océano", "hacer pan", "los coches eléctricos", "la historia de Roma", "aprender a nadar", "los volcanes", "las bibliotecas", "un día de lluvia", "el ajedrez", "el reciclaje"],
 "it": ["l'oceano", "fare il pane", "le auto elettriche", "la storia di Roma", "imparare a nuotare", "i vulcani", "le biblioteche", "una giornata di pioggia", "gli scacchi", "il riciclaggio"],
 "ru": ["океан", "выпечка хлеба", "электромобили", "история Рима", "обучение плаванию", "вулканы", "публичные библиотеки", "дождливый день", "шахматы", "переработка отходов"],
 "zh": ["海洋", "烤面包", "电动汽车", "罗马的历史", "学游泳", "火山", "公共图书馆", "下雨天", "国际象棋", "垃圾回收"],
 "ja": ["海", "パン作り", "電気自動車", "ローマの歴史", "水泳の学習", "火山", "公共図書館", "雨の日", "チェス", "リサイクル"],
 "ar": ["المحيط", "صناعة الخبز", "السيارات الكهربائية", "تاريخ روما", "تعلم السباحة", "البراكين", "المكتبات العامة", "يوم ممطر", "الشطرنج", "إعادة التدوير"],
 "hi": ["समुद्र", "रोटी बनाना", "इलेक्ट्रिक कारें", "रोम का इतिहास", "तैरना सीखना", "ज्वालामुखी", "सार्वजनिक पुस्तकालय", "बरसात का दिन", "शतरंज", "रीसाइक्लिंग"],
}
CHAT = {
 "en": ["Explain {t} in simple words.", "Write a short story about {t}.", "Give me three tips about {t}.", "Write a short poem about {t}."],
 "fr": ["Explique {t} avec des mots simples.", "Écris une courte histoire sur {t}.", "Donne-moi trois conseils sur {t}.", "Écris un court poème sur {t}."],
 "de": ["Erkläre {t} mit einfachen Worten.", "Schreibe eine kurze Geschichte über {t}.", "Gib mir drei Tipps zu {t}.", "Schreibe ein kurzes Gedicht über {t}."],
 "es": ["Explica {t} con palabras sencillas.", "Escribe un cuento corto sobre {t}.", "Dame tres consejos sobre {t}.", "Escribe un poema corto sobre {t}."],
 "it": ["Spiega {t} con parole semplici.", "Scrivi un breve racconto su {t}.", "Dammi tre consigli su {t}.", "Scrivi una breve poesia su {t}."],
 "ru": ["Объясни простыми словами: {t}.", "Напиши короткий рассказ про {t}.", "Дай три совета про {t}.", "Напиши короткое стихотворение про {t}."],
 "zh": ["用简单的话解释一下{t}。", "写一个关于{t}的短故事。", "给我三条关于{t}的建议。", "写一首关于{t}的短诗。"],
 "ja": ["{t}について簡単な言葉で説明してください。", "{t}についての短い物語を書いてください。", "{t}について三つのアドバイスをください。", "{t}についての短い詩を書いてください。"],
 "ar": ["اشرح {t} بكلمات بسيطة.", "اكتب قصة قصيرة عن {t}.", "أعطني ثلاث نصائح حول {t}.", "اكتب قصيدة قصيرة عن {t}."],
 "hi": ["{t} के बारे में सरल शब्दों में समझाइए।", "{t} के बारे में एक छोटी कहानी लिखिए।", "{t} के बारे में तीन सुझाव दीजिए।", "{t} पर एक छोटी कविता लिखिए।"],
}
PL = ["Python", "JavaScript", "TypeScript", "Rust", "Go", "C", "Java", "Ruby", "Bash", "C++", "PHP", "Kotlin"]
TASKS = ["reverses a string", "checks whether a number is prime", "merges two sorted lists", "counts the words in a text", "computes the factorial of n", "removes duplicates from a list",
         "finds the largest element of an array", "converts Celsius to Fahrenheit", "checks if a string is a palindrome", "reads a file line by line and counts the lines",
         "returns the n-th Fibonacci number", "sorts a list of names alphabetically"]
CODE = ["Write a {pl} function that {task}.", "Écris une fonction {pl} qui {task}. Explique brièvement.", "Schreibe eine {pl}-Funktion, die Folgendes tut: {task}. Antworte mit Code.",
        "Escribe una función en {pl} que haga lo siguiente: {task}.", "用{pl}写一个函数：{task}。请附上简短说明。", "{pl}で次の処理をする関数を書いてください：{task}。",
        "Напиши функцию на {pl}, которая делает следующее: {task}.", "Show a unit test and the implementation in {pl}: a function that {task}."]
THINGS = ["a book", "a user account", "a restaurant order", "a weather report", "a flight booking", "a product in a shop", "a calendar event", "a movie", "a bank transaction", "a recipe", "a sensor reading", "a job offer"]
JSON_T = ["Return only valid JSON describing {x}, with at least five fields.", "Give a JSON Schema for {x}, then one valid example.", "Renvoie uniquement un objet JSON décrivant {x}, avec cinq champs au moins.",
          "Gib ausschließlich gültiges JSON zurück, das {x} beschreibt.", "Devuelve solo un JSON válido que describa {x}, con al menos cinco campos.", "只返回一个有效的JSON，描述{x}，至少五个字段。",
          "Write a YAML configuration for {x} and the same data as JSON."]
MATH_T = {"en": "A shop sells {a} apples per box and {b} boxes were sold. {c} apples are rotten. How many good apples were sold? Show the steps.",
          "fr": "Un magasin vend {a} pommes par caisse et {b} caisses ont été vendues. {c} pommes sont pourries. Combien de bonnes pommes ont été vendues ? Détaille.",
          "de": "Ein Laden verkauft {a} Äpfel pro Kiste und {b} Kisten wurden verkauft. {c} Äpfel sind faul. Wie viele gute Äpfel wurden verkauft? Rechne vor.",
          "es": "Una tienda vende {a} manzanas por caja y se vendieron {b} cajas. {c} manzanas están podridas. ¿Cuántas manzanas buenas se vendieron? Explica los pasos.",
          "zh": "一家商店每箱卖{a}个苹果，一共卖出{b}箱，其中{c}个苹果已经腐烂。卖出了多少个好苹果？请写出步骤。",
          "ja": "ある店では1箱に{a}個のりんごが入っていて、{b}箱売れました。そのうち{c}個は腐っていました。良いりんごは何個売れましたか。途中式も書いてください。",
          "ru": "Магазин продаёт яблоки по {a} штук в ящике, продано {b} ящиков. {c} яблок гнилые. Сколько хороших яблок продано? Покажи решение."}
ALG = ["Solve for x: {a}x + {b} = {c}.", "Compute the derivative of f(x) = {a}x^3 + {b}x^2 - {c}x.", "What is {a} * {b} + {c}? Explain the multiplication step by step.",
       "Calcule l'intégrale de {a}x + {b} entre 0 et {c}.", "Find the greatest common divisor of {a} and {b}{c}."]
TOOLS = [("get_weather", "city (string), unit (celsius|fahrenheit)"), ("search_web", "query (string), max_results (integer)"), ("send_email", "to (string), subject (string), body (string)"),
         ("set_timer", "minutes (integer), label (string)"), ("convert_currency", "amount (number), from (string), to (string)"), ("create_event", "title (string), date (string), time (string)")]
ASK = {"get_weather": ["What is the weather like in Lyon today?", "Quel temps fait-il à Berlin ?", "¿Qué tiempo hace en Madrid? En grados Celsius.", "东京今天天气怎么样？"],
       "search_web": ["Look up the latest news about solar panels.", "Cherche des recettes de tarte aux pommes.", "Suche nach den besten Wanderwegen in Tirol."],
       "send_email": ["Email Anna to say the meeting moved to Friday.", "Envoie un mail à Paul pour confirmer le rendez-vous de demain.", "Envía un correo a Marta con el informe adjunto."],
       "set_timer": ["Set a timer for 12 minutes for the pasta.", "Mets un minuteur de 25 minutes pour le gâteau.", "10分のタイマーをセットして。"],
       "convert_currency": ["How much is 250 euros in US dollars?", "Convertis 80 livres en yens.", "Wie viel sind 1000 Yen in Euro?"],
       "create_event": ["Add a dentist appointment on March 3rd at 9:30.", "Crée un événement « anniversaire de Léa » le 14 juin à 19 h.", "Programa una reunión el lunes a las 10:00."]}
SQL_T = ["Write a SQL query that returns the {n} best-paid employees from a table employees(id, name, salary, department).", "Write a SQL query that counts orders per customer from orders(id, customer_id, total), keeping customers with more than {n} orders.",
         "Écris une requête SQL qui liste les {n} produits les plus vendus à partir de sales(product_id, quantity).", "Write a regular expression that matches {x}, and explain it.", "Write a shell one-liner that {x2}."]
RX = ["a date such as 2024-03-15", "an email address", "a French postal code", "an IPv4 address"]
SH = ["lists the ten largest files of a directory", "counts the lines of every .txt file", "renames all .jpeg files to .jpg", "shows the five most used words of a text file"]


def build(seed=7):
    r = random.Random(seed); cats = {k: [] for k in ("chat", "code", "json", "math", "tool", "sql")}
    for l in TOPICS:
        for t in TOPICS[l]:
            for c in CHAT[l]: cats["chat"].append(c.format(t=t))
    for pl in PL:
        for task in TASKS:
            for tpl in r.sample(CODE, 2): cats["code"].append(tpl.format(pl=pl, task=task))
    for x in THINGS:
        for tpl in JSON_T: cats["json"].append(tpl.format(x=x))
    for l, tpl in MATH_T.items():
        for _ in range(25):
            a, b = r.randint(6, 48), r.randint(3, 40); cats["math"].append(tpl.format(a=a, b=b, c=r.randint(1, a)))
    for _ in range(80): cats["math"].append(r.choice(ALG).format(a=r.randint(2, 19), b=r.randint(2, 99), c=r.randint(3, 120)))
    for name, args in TOOLS:
        for q in ASK[name]:
            cats["tool"].append("You can call this function by answering with a JSON object {\"name\": ..., \"arguments\": {...}}.\nFunction: %s(%s)\nUser request: %s" % (name, args, q))
    for tpl in SQL_T:
        for _ in range(8):
            cats["sql"].append(tpl.format(n=r.randint(2, 10), x=r.choice(RX), x2=r.choice(SH)))
    for v in cats.values(): r.shuffle(v)
    out = []
    while any(cats.values()):                       # round robin over categories (chat counts for two shares)
        for k in ("chat", "code", "json", "math", "tool", "chat", "sql"):
            if cats[k]: out.append(cats[k].pop())
    return out


if __name__ == "__main__":
    p = build(); print("\n".join(" ".join(x.split()) for x in p))
