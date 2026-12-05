import re

from app.domain.directive import Objective

CLAUSES = re.compile(r"[.;\n!?]+|,\s*(?:а|но|и|также)\s+|\s+(?:а также|а|но|and|but)\s+")
NEGATION = re.compile(
    r"\bне\b|\bнет\b|\bбез\b|исключ|убер|убра|запрет|нельзя|слома|неисправ|недоступ|пропуст|"
    r"ненуж|игнор|\bavoid\b|\bwithout\b|\bexclude\b|\bdon'?t\b|\bnot\b|\bno\b|\bskip\b|\bremove\b"
)
RESET = re.compile(r"сбрось|сбросить|отмени\s+вс|отменить\s+вс|\breset\b|с\s+нуля|начни\s+заново")
EXPLAIN = re.compile(r"почему|зачем|\bwhy\b|об[ъь]?ясн|обоснуй|\bexplain\b")
OVERVIEW = re.compile(
    r"происход|расскаж|опиши|сводк|кратко|\bсуть\b|что\s+(?:это|тут|здесь)\b|"
    r"\bwhat\b|\boverview\b|\bsummar|\bhelp\b|помоги|помощь"
)
RELEASE = re.compile(
    r"отмени|сними\s+запрет|разреши|снова\s+можно|можно\s+использ|\ballow\b|\bundo\b"
)
RESTORE = re.compile(r"верни|восстанов|добав|\bнужн[аыо]?\b|\brestore\b|\bkeep\b|\badd\b")
ACCEPT = re.compile(r"(принима|согла[сш]|допуст|\baccept)")
RISK_WORD = re.compile(r"риск|\brisk")
ELSEWHERE = re.compile(
    r"друг(?:ой|ом|ую|ого)\s+станк|друг(?:ой|ом|ую)\s+станок|\banother machine|elsewhere"
)
OBJECTIVES = (
    (
        re.compile(
            r"(меньше|минимум|минимиз\w*|меньшим)\s+(переустанов|смен|станк|перемещ)|fewer setups"
        ),
        Objective.SETUPS,
    ),
    (
        re.compile(
            r"(меньше|минимальн\w*|минимиз\w*|ниже)\s+риск|надежн|lower risk|min(imal)? risk"
        ),
        Objective.RISK,
    ),
    (re.compile(r"баланс|по умолчанию|balanced"), Objective.BALANCED),
)
ORDER_PAIR = re.compile(
    r"(op\s*\d{2}|\b\d{3}\b)\s*(до|перед|раньше|прежде|before|после|after)\s*(op\s*\d{2}|\b\d{3}\b)"
)
FIRST_THEN = re.compile(
    r"сначала\s+(.+?)[,\s]+(?:а\s+)?(?:потом|затем)\s+([^.;\n]+)|first\s+(.+?)[,\s]+then\s+([^.;\n]+)"
)
ROLE_BEFORE = (
    (re.compile(r"(\bне(?:\s+\w+)?|\bбез|кроме|except|\bnot(?:\s+\w+)?|don'?t\s+\w+)\s*$"), "neg"),
    (re.compile(r"(\bс|\bсо|from)\s*$"), "from"),
    (re.compile(r"(\bна|\bto|\bon|→|->|\bв|использ\w*)\s*$"), "pos"),
)
