# -*- coding: utf-8 -*-
"""ミエルームHPで配る Excel のひな形5種類を作る（mieroom/assets/templates/*.xlsx）。

使い方: python scripts/make-mieroom-templates.py
そのあと scripts/finish-mieroom-templates.ps1 を実行する（Excel で開いて計算し直し、値を入れて保存。見本の画像も作る）。

決まり
- 見本の行は架空の名前だけ（実在の人・会社・物件を書かない）。マクロは使わない
- 色が付いた列（薄い灰色）は計算の列。白い列だけ入力する
- 関数は COUNTIFS・SUMIFS など、どの Excel でも動くものだけを使う
"""
import datetime as dt
import os
from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mieroom', 'assets', 'templates')
FONT = '游ゴシック'
GREEN, GREEN_L, GREY, INPUT = '0A7F5A', 'E8F6F1', 'F1F4F3', 'FFF8DC'
RED_L, RED, AMB_L, AMB, OK_L, OK_D = 'FDE9E4', 'B3402A', 'FDF3DC', '8A5A00', 'E3F5EC', '0A6B4B'
thin = Side(style='thin', color='CBD5D1')
gap = Side(style='thick', color='FFFFFF')     # 隣り合う集計の間の白い区切り
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
FIRST, ROWS = 8, 300            # 表の1行目と行数
LAST = FIRST + ROWS - 1
D = dt.date
YEN, DATE = '#,##0', 'yyyy/m/d'


def f(size=10.5, bold=False, color='1B2B26', **k):
    return Font(name=FONT, size=size, bold=bold, color=color, **k)


def fill(c):
    return PatternFill('solid', fgColor=c)


def cfill(c):
    """条件付き書式の地の色（Excel は bgColor の側を見る）"""
    return PatternFill('solid', fgColor=c, bgColor=c)


def put(ws, ref, v, font=None, bg=None, fmt=None, al=None, box=False):
    c = ws[ref]
    c.value = v
    c.font = font or f()
    if bg:
        c.fill = fill(bg)
    if fmt:
        c.number_format = fmt
    c.alignment = al or Alignment(vertical='center')
    if box:
        c.border = BOX
    return c


def book(title):
    wb = Workbook()
    wb.properties.creator = 'ミエルーム'
    wb.properties.lastModifiedBy = 'ミエルーム'
    wb.properties.title = title
    return wb


def page(ws, landscape=True, rows=None):
    ws.sheet_view.showGridLines = False
    ws.page_setup.paperSize = 9
    ws.page_setup.orientation = 'landscape' if landscape else 'portrait'
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins.left = ws.page_margins.right = 0.4
    ws.page_margins.top = ws.page_margins.bottom = 0.5
    ws.oddFooter.center.text = 'ミエルーム（mieroom.cloud）の無料ひな形'
    ws.oddFooter.center.size = 8
    if rows:
        ws.print_title_rows = rows


def title(ws, text, note):
    ws.row_dimensions[1].height = 30
    put(ws, 'A1', text, f(17, True, GREEN))
    put(ws, 'A2', note, f(10, color='55665F'))


def kpi(ws, items, row=4):
    """上の集計。items = [(列番号, 見出し, 式, 表示形式)]。見出しの下に数字"""
    for col, lab, formula, fmt in items:
        for r in (row, row + 1):
            ws.merge_cells(start_row=r, start_column=col, end_row=r, end_column=col + 1)
            for c in (col, col + 1):
                ws.cell(r, c).fill = fill(GREEN_L)
                ws.cell(r, c).border = Border(left=gap if c == col else None, right=gap if c > col else None)
        put(ws, f'{L(col)}{row}', lab, f(9.5, True, '3B5A50'), GREEN_L, al=Alignment(horizontal='center', vertical='center'))
        put(ws, f'{L(col)}{row + 1}', formula, f(15, True, GREEN), GREEN_L, fmt, Alignment(horizontal='center', vertical='center'))
    ws.row_dimensions[row].height = 19
    ws.row_dimensions[row + 1].height = 28


def table(ws, cols, samples):
    """cols = [(見出し, 幅, 種類, 式 or 選択肢の範囲)]。種類: text date yen time num calc no list"""
    head = FIRST - 1
    ws.row_dimensions[head].height = 34
    for i, (name, width, kind, extra) in enumerate(cols, 1):
        col = L(i)
        ws.column_dimensions[col].width = width
        put(ws, f'{col}{head}', name, f(10, True, 'FFFFFF'), GREEN, box=True,
            al=Alignment(horizontal='center', vertical='center', wrap_text=True))
        rng = f'{col}{FIRST}:{col}{LAST}'
        if kind == 'list':
            dv = DataValidation(type='list', formula1=extra, allow_blank=True)
            dv.showErrorMessage = True          # これが無いと、文を用意しても Excel は黙って受け取る
            dv.error, dv.errorTitle = '「設定」シートの一覧から選んでください（一覧に足すこともできます）', '一覧にない言葉です'
            ws.add_data_validation(dv)
            dv.add(rng)
        if kind == 'date':
            dv = DataValidation(type='date', operator='greaterThan', formula1='36526', allow_blank=True)
            dv.showErrorMessage = True
            dv.error, dv.errorTitle = '「2027/1/15」のように日付で入力してください', '日付ではありません'
            ws.add_data_validation(dv)
            dv.add(rng)
        if kind == 'time':
            dv = DataValidation(type='time', operator='between', formula1='0', formula2='0.999988', allow_blank=True)
            dv.showErrorMessage = True
            dv.error, dv.errorTitle = '「9:30」のように時刻だけを入力してください', '時刻ではありません'
            ws.add_data_validation(dv)
            dv.add(rng)
        if kind == 'yen':
            dv = DataValidation(type='decimal', operator='between', formula1='-1000000000', formula2='1000000000', allow_blank=True)
            dv.showErrorMessage = True
            dv.error, dv.errorTitle = '「68000」のように数字だけを入力してください', '数字ではありません'
            ws.add_data_validation(dv)
            dv.add(rng)
    fmts = {'date': DATE, 'yen': YEN, 'calc': YEN, 'time': 'h:mm', 'num': '#,##0', 'no': '0', 'calctext': 'General'}
    for r in range(FIRST, LAST + 1):
        row = samples[r - FIRST] if r - FIRST < len(samples) else []
        for i, (name, width, kind, extra) in enumerate(cols, 1):
            c = ws.cell(r, i)
            c.border, c.font = BOX, f(10)
            c.number_format = fmts.get(kind, 'General')
            c.alignment = Alignment(vertical='center', horizontal={'date': 'center', 'time': 'center', 'list': 'center', 'no': 'center', 'calctext': 'center'}.get(kind),
                                    shrink_to_fit=kind in ('text', 'list'))
            if kind in ('calc', 'calctext', 'no'):
                c.value = extra.replace('#', str(r))
                c.fill = fill(GREY)
            elif i - 1 < len(row) and row[i - 1] is not None:
                c.value = row[i - 1]
    ws.auto_filter.ref = f'A{head}:{L(len(cols))}{LAST}'
    ws.sheet_view.zoomScale = 90


def paint(ws, col, last_col, rules):
    """状態の列の言葉で色を付ける。rules = [(言葉, 地の色, 文字の色)]"""
    for word, bg, fg in rules:
        ws.conditional_formatting.add(f'{col}{FIRST}:{col}{LAST}', FormulaRule(formula=[f'${col}{FIRST}="{word}"'], fill=cfill(bg), font=Font(color=fg, bold=True)))


def settings(wb, lists):
    """設定シート。lists = [(見出し, [言葉...], 説明, 枠の数（省くと20）)]。戻り値は {見出し: 範囲}"""
    ws = wb.create_sheet('設定')
    page(ws)
    big = [(x[0], x[3]) for x in lists if len(x) > 3]
    many = ''.join(f'{a}は{b}個、' for a, b in big) + ('ほかは20個まで' if big else 'それぞれ20個まで')
    title(ws, '設定', '表で選べる言葉の一覧です。ここを書き換えると、表の選択肢と集計に反映されます（' + many + '）')
    out = {}
    for i, (name, words, note, *cap) in enumerate(lists):
        cap = cap[0] if cap else 20
        col = L(i * 2 + 1)
        ws.column_dimensions[col].width = 24
        ws.column_dimensions[L(i * 2 + 2)].width = 3
        put(ws, f'{col}4', name, f(10.5, True, 'FFFFFF'), GREEN, box=True, al=Alignment(horizontal='center', vertical='center'))
        put(ws, f'{col}{5 + cap}', note, f(9, color='6B7B75'), al=Alignment(wrap_text=True, vertical='top'))
        ws.row_dimensions[5 + cap].height = 48
        for k in range(cap):
            put(ws, f'{col}{5 + k}', words[k] if k < len(words) else None, box=True)
        out[name] = f'設定!${col}$5:${col}${4 + cap}'
    return out


def howto(wb, lines, link):
    ws = wb.create_sheet('使い方')
    page(ws, landscape=False)
    ws.column_dimensions['A'].width = 5
    ws.column_dimensions['B'].width = 92
    title(ws, '使い方', '最初に、ここを読んでください')
    r = 4
    for n, (head, body) in enumerate(lines, 1):
        put(ws, f'A{r}', n, f(11, True, 'FFFFFF'), GREEN, al=Alignment(horizontal='center', vertical='center'))
        put(ws, f'B{r}', head, f(11.5, True))
        put(ws, f'B{r + 1}', body, f(10.5, color='3E4F48'), al=Alignment(wrap_text=True, vertical='top'))
        ws.row_dimensions[r].height = 22
        ws.row_dimensions[r + 1].height = 17 * (1 + len(body) // 46) + 8
        r += 3
    put(ws, f'B{r}', 'このひな形は、ミエルーム（賃貸仲介会社のための業務管理システム）が無料で配っています。社内での利用・書き換えは自由です。', f(9.5, color='6B7B75'), al=Alignment(wrap_text=True, vertical='top'))
    ws.row_dimensions[r].height = 32
    c = put(ws, f'B{r + 1}', '入力や集計の手間を減らしたいときは、ミエルームをご覧ください（mieroom.cloud）', f(10, True, '0A6BC2', underline='single'))
    c.hyperlink = link


COMMON = [
    ('見本の行を消す', '表に入っている「見本」の行は、白い列だけを選んで Delete キーで消してください。灰色の列は計算の式が入っているので、消さないでください。'),
    ('「設定」シートを自分の店に合わせる', '担当者・媒体などの一覧を書き換えると、表の選択肢と集計がそのまま変わります。'),
    ('印刷するときは、使っている行だけを選ぶ', '表は300行まで用意してあります。印刷したい行を選んでから「選択した部分を印刷」にすると、空の行が出ません。'),
]
STAFF = ['佐藤', '鈴木', '田中']
MEDIA = ['SUUMO', "HOME'S", 'at home', '自社サイト', 'Googleマップ', 'LINE・SNS', '紹介', '飛び込み']


def summary(ws, top, name, src, heads, rowf, fmts, widths, n=20, total=True, total_skip=()):
    """「設定」の一覧ごとに集計する表。rowf(r, key) が式の並びを返す"""
    put(ws, f'A{top}', name, f(12, True, GREEN))
    for i, h in enumerate(heads, 1):
        put(ws, f'{L(i)}{top + 1}', h, f(10, True, 'FFFFFF'), GREEN, box=True, al=Alignment(horizontal='center', vertical='center', wrap_text=True))
        ws.column_dimensions[L(i)].width = max(widths[i - 1], ws.column_dimensions[L(i)].width if ws.column_dimensions[L(i)].customWidth else 0)
    ws.row_dimensions[top + 1].height = 32
    sheet, area = src.split('!')
    col = area.split('$')[1]
    for k in range(n):
        r = top + 2 + k
        ref = f'{sheet}!${col}${5 + k}'
        put(ws, f'A{r}', f'=IF({ref}="","",{ref})', box=True)
        for i, x in enumerate(rowf(r), 2):
            inp = x is None
            put(ws, f'{L(i)}{r}', None if inp else f'=IF($A{r}="","",{x})', bg=None if inp else GREY, fmt=fmts[i - 2], box=True)
    if total:
        r = top + 2 + n
        put(ws, f'A{r}', '合計', f(10.5, True), GREEN_L, box=True)
        for i in range(2, len(heads) + 1):
            v = None if i in total_skip else f'=SUM({L(i)}{top + 2}:{L(i)}{r - 1})'
            put(ws, f'{L(i)}{r}', v, f(10.5, True), GREEN_L, fmts[i - 2], box=True)
    return top + 2 + n + 2


def month_cell(ws, ref, label_ref, v):
    put(ws, label_ref, '集計する月', f(10, True), al=Alignment(horizontal='right', vertical='center'))
    put(ws, ref, v, f(12, True), INPUT, 'yyyy"年"m"月"', Alignment(horizontal='center', vertical='center'), box=True)


# ---------------------------------------------------------------- 1. 申込管理表
def moushikomi():
    wb = book('賃貸仲介の申込管理表')
    ws = wb.active
    ws.title = '申込管理表'
    lists = settings(wb, [
        ('担当者', STAFF, '担当者の名前'),
        ('店舗', ['本店', '駅前店'], '1店舗だけなら1つでかまいません'),
        ('媒体', MEDIA, 'お客様が最初に見た所'),
        ('審査', ['未提出', '審査中', '○', '×'], ''),
        ('状態', ['申込', '契約', '入金済み', 'キャンセル'], '「入金済み」「キャンセル」は集計に使うので、言葉を変えないでください'),
    ])
    cols = [
        ('No', 5, 'no', '=IF(B#="","",ROW()-7)'), ('申込日', 11.5, 'date', None), ('店舗', 9, 'list', lists['店舗']), ('担当者', 9, 'list', lists['担当者']),
        ('媒体', 11, 'list', lists['媒体']), ('お客様名', 13, 'text', None), ('物件名・部屋番号', 21, 'text', None), ('家賃', 10, 'yen', None),
        ('仲介手数料', 11, 'yen', None), ('AD\n（広告料）', 12, 'yen', None), ('その他\n（付帯など）', 13, 'yen', None),
        ('売上の合計', 12, 'calc', '=IF(B#="","",SUM(I#:K#))'), ('審査', 9, 'list', lists['審査']), ('契約日', 11.5, 'date', None), ('入居日', 11.5, 'date', None),
        ('状態', 11, 'list', lists['状態']), ('入金した額', 12, 'yen', None), ('最後の\n入金日', 11.5, 'date', None),
        ('残り', 12, 'calc', '=IF(B#="","",IF(P#="キャンセル",0,L#-Q#))'), ('メモ', 24, 'text', None),
    ]
    s = [
        [None, D(2026, 12, 2), '本店', '佐藤', 'SUUMO', '見本 一郎', '見本マンション 101', 68000, 74800, 68000, 16500, None, '○', D(2026, 12, 8), D(2026, 12, 20), '入金済み', 159300, D(2026, 12, 18), None, '見本の行です'],
        [None, D(2026, 12, 5), '本店', '鈴木', 'at home', '見本 二子', '見本ハイツ 205', 55000, 60500, 110000, 0, None, '○', D(2026, 12, 12), D(2027, 1, 10), '契約', 60500, D(2026, 12, 12), None, 'ADは後払い（見本）'],
        [None, D(2026, 12, 11), '駅前店', '田中', "HOME'S", '見本 三郎', '見本コーポ 302', 72000, 39600, 72000, 22000, None, '審査中', None, D(2027, 1, 20), '申込', None, None, None, '見本の行です'],
        [None, D(2026, 12, 14), '駅前店', '田中', '紹介', '見本 四季', '見本レジデンス 1203', 98000, 107800, 0, 16500, None, '×', None, None, 'キャンセル', None, None, None, '審査で見送り（見本）'],
    ]
    table(ws, cols, s)
    page(ws, rows=f'{FIRST - 1}:{FIRST - 1}')
    title(ws, '賃貸仲介の申込管理表', '申込から入金までを、1件1行で追う表です。白い列に入力すると、灰色の列と上の数字は自動で計算されます')
    M = '$T$4'
    month_cell(ws, 'T4', 'S4', D(2026, 12, 1))
    b, p = f'$B${FIRST}:$B${LAST}', f'$P${FIRST}:$P${LAST}'
    cond = f'{b},">="&{M},{b},"<"&EDATE({M},1),{p},"<>キャンセル"'
    kpi(ws, [
        (2, 'この月の申込（件）', f'=COUNTIFS({cond})', '0'),
        (5, 'この月の申込の売上', f'=SUMIFS($L${FIRST}:$L${LAST},{cond})', YEN),
        (8, 'この月の申込の入金済み', f'=SUMIFS($Q${FIRST}:$Q${LAST},{cond})', YEN),
        (11, '残りの合計（全部の月）', f'=SUM($S${FIRST}:$S${LAST})', YEN),
        (14, 'この月のキャンセル（件）', f'=COUNTIFS({b},">="&{M},{b},"<"&EDATE({M},1),{p},"キャンセル")', '0'),
    ])
    ws.column_dimensions['S'].width = 16
    paint(ws, 'P', 'T', [('入金済み', OK_L, OK_D), ('契約', GREEN_L, GREEN), ('キャンセル', 'E6E9E8', '6B7B75'), ('申込', AMB_L, AMB)])
    ws.conditional_formatting.add(f'S{FIRST}:S{LAST}', FormulaRule(formula=[f'AND(ISNUMBER($S{FIRST}),$S{FIRST}>0,$P{FIRST}="入金済み")'], fill=cfill(RED_L), font=Font(color=RED, bold=True)))
    ws.freeze_panes = f'G{FIRST}'

    g = wb.create_sheet('まとめ', 1)
    page(g)
    title(g, 'まとめ', '「申込管理表」の右上で選んだ月の、担当者別・媒体別の数字です（キャンセルは件数と金額に入れていません）')
    put(g, 'A3', "=申込管理表!T4", f(13, True), fmt='yyyy"年"m"月"', al=Alignment(horizontal='left', vertical='center'))
    T, MM = '申込管理表!', '申込管理表!$T$4'
    def rng(c): return f'{T}${c}${FIRST}:${c}${LAST}'
    def rowf(key):
        base = f'{rng("B")},">="&{MM},{rng("B")},"<"&EDATE({MM},1)'
        def h(r):
            c = f'{base},{rng("P")},"<>キャンセル",{rng(key)},$A{r}'
            return [f'COUNTIFS({c})', f'SUMIFS({rng("L")},{c})', f'SUMIFS({rng("Q")},{c})', f'SUMIFS({rng("S")},{c})',
                    f'COUNTIFS({base},{rng("P")},"キャンセル",{rng(key)},$A{r})']
        return h
    heads = ['申込（件）', '売上の合計', '入金した額', '残り', 'キャンセル（件）']
    fm, wd = ['0', YEN, YEN, YEN, '0'], [20, 13, 16, 16, 16, 15]
    nxt = summary(g, 5, '担当者別', lists['担当者'], ['担当者'] + heads, rowf('D'), fm, wd)
    summary(g, nxt, '媒体別', lists['媒体'], ['媒体'] + heads, rowf('E'), fm, wd)
    howto(wb, COMMON + [
        ('申込が入ったら1行足す', '申込日・担当者・媒体・お客様名・物件名を入れます。仲介手数料・AD・その他は、税込か税別かを店でそろえて入れてください。'),
        ('お金が入ったら「入金した額」を書き換える', '一部だけ入ったときは、それまでに入った合計を入れます。右の「残り」が自動で減ります。全部入ったら状態を「入金済み」にします。'),
        ('月が変わったら右上の月を変える', '黄色のセルに「2027/1/1」のように、その月の1日を入れると、上の数字と「まとめ」シートがその月に切り替わります。'),
        ('赤くなった「残り」を確かめる', '状態が「入金済み」なのに残りがあると、「残り」の欄が赤くなります。金額の入れ間違いか、受け取り漏れです。'),
    ], 'https://mieroom.cloud/guide/moushikomi-nyukin.html')
    wb.save(os.path.join(OUT, 'moushikomi-kanrihyo.xlsx'))


# ---------------------------------------------------------------- 2. 後ADの入金表
def goad():
    wb = book('後ADの入金管理表')
    ws = wb.active
    ws.title = '後AD入金表'
    lists = settings(wb, [
        ('管理会社', ['見本管理A社', '見本管理B社', '見本管理C社'], '管理会社・元付会社の名前。集計に使います', 60),
        ('担当者', STAFF, '担当者の名前'),
        ('店舗', ['本店', '駅前店'], '1店舗だけなら1つでかまいません'),
    ])
    cols = [
        ('No', 5, 'no', '=IF(H#="","",ROW()-7)'), ('契約日', 11.5, 'date', None), ('入居日', 11.5, 'date', None), ('店舗', 9, 'list', lists['店舗']), ('担当者', 9, 'list', lists['担当者']),
        ('お客様名', 13, 'text', None), ('物件名・部屋番号', 21, 'text', None), ('管理会社', 18, 'list', lists['管理会社']), ('ADの金額', 12, 'yen', None),
        ('請求書を\n送った日', 11.5, 'date', None), ('入金予定日', 11.5, 'date', None), ('入った額', 12, 'yen', None), ('入金日', 11.5, 'date', None),
        ('残り', 12, 'calc', '=IF(I#="","",I#-L#)'),
        ('状態', 13, 'calctext', '=IF(I#="","",IF(N#<=0,"入金済み",IF(AND(K#<>"",K#<$Q$4),"期限を過ぎた",IF(L#>0,"一部だけ入金",IF(J#="","請求書がまだ","入金待ち")))))'),
        ('遅れ\n（日）', 12, 'calc', '=IF(O#="期限を過ぎた",$Q$4-K#,"")'), ('催促した日・メモ', 28, 'text', None),
    ]
    s = [
        [None, D(2026, 11, 10), D(2026, 11, 25), '本店', '佐藤', '見本 一郎', '見本マンション 101', '見本管理A社', 68000, D(2026, 11, 26), D(2026, 12, 10), 68000, D(2026, 12, 10), None, None, None, '見本の行です'],
        [None, D(2026, 11, 18), D(2026, 12, 1), '本店', '鈴木', '見本 二子', '見本ハイツ 205', '見本管理B社', 110000, D(2026, 12, 2), D(2026, 12, 15), None, None, None, None, None, '12/17 電話で確認（見本）'],
        [None, D(2026, 12, 5), D(2026, 12, 20), '駅前店', '田中', '見本 三郎', '見本コーポ 302', '見本管理A社', 72000, D(2026, 12, 21), D(2027, 1, 31), 36000, D(2026, 12, 22), None, None, None, '半分だけ先に入金（見本）'],
        [None, D(2026, 12, 12), D(2027, 1, 10), '駅前店', '田中', '見本 五月', '見本レジデンス 803', '見本管理C社', 98000, None, D(2027, 2, 10), None, None, None, None, None, '入居後に請求（見本）'],
    ]
    table(ws, cols, s)
    page(ws, rows=f'{FIRST - 1}:{FIRST - 1}')
    title(ws, '後AD（あと払いの広告料）の入金表', '契約のあとに管理会社から入るADを、1件ずつ追う表です。期限を過ぎた案件は「状態」が赤く、請求書がまだの案件は「請求書を送った日」が黄色になります')
    put(ws, 'P4', '今日の日付', f(10, True), al=Alignment(horizontal='right', vertical='center'))
    put(ws, 'Q4', '=TODAY()', f(12, True), GREY, 'yyyy/m/d', Alignment(horizontal='center', vertical='center'), box=True)
    o, n, k, i, j = (f'${c}${FIRST}:${c}${LAST}' for c in 'ONKIJ')
    kpi(ws, [
        (2, 'まだ入っていないAD', f'=SUM({n})', YEN),
        (5, '期限を過ぎた額', f'=SUMIFS({n},{o},"期限を過ぎた")', YEN),
        (8, '期限を過ぎた件数', f'=COUNTIFS({o},"期限を過ぎた")', '0'),
        (11, '今月入る予定の残り', f'=SUMIFS({n},{k},">="&DATE(YEAR($Q$4),MONTH($Q$4),1),{k},"<"&EDATE(DATE(YEAR($Q$4),MONTH($Q$4),1),1))', YEN),
        (14, '請求書がまだの件数', f'=COUNTIFS({i},">0",{j},"",{n},">0")', '0'),
    ])
    paint(ws, 'O', 'Q', [('期限を過ぎた', RED_L, RED), ('入金済み', OK_L, OK_D), ('一部だけ入金', AMB_L, AMB), ('請求書がまだ', AMB_L, AMB)])
    # 期限を過ぎると「状態」は「期限を過ぎた」が優先になるので、請求書の送り忘れは日付の欄の色で分かるようにする
    ws.conditional_formatting.add(f'J{FIRST}:J{LAST}', FormulaRule(formula=[f'AND(N($I{FIRST})>0,$J{FIRST}="",N($N{FIRST})>0)'], fill=cfill('FFE08A')))
    ws.freeze_panes = f'H{FIRST}'
    g = wb.create_sheet('管理会社別', 1)
    page(g)
    title(g, '管理会社別のまとめ', '管理会社ごとに、ADの合計・入った額・残り・期限を過ぎた額を出します')
    def rng(c): return f'後AD入金表!${c}${FIRST}:${c}${LAST}'
    def rf(key):
        def h(r):
            c = f'{rng(key)},$A{r}'
            return [f'COUNTIFS({c})', f'SUMIFS({rng("I")},{c})', f'SUMIFS({rng("L")},{c})', f'SUMIFS({rng("N")},{c})', f'SUMIFS({rng("N")},{c},{rng("O")},"期限を過ぎた")']
        return h
    heads = ['件数', 'ADの合計', '入った額', '残り', '期限を過ぎた額']
    fm, wd = ['0', YEN, YEN, YEN, YEN], [24, 10, 16, 16, 16, 17]
    nxt = summary(g, 4, '管理会社別', lists['管理会社'], ['管理会社'] + heads, rf('H'), fm, wd, n=60)
    summary(g, nxt, '担当者別', lists['担当者'], ['担当者'] + heads, rf('E'), fm, wd)
    howto(wb, COMMON + [
        ('契約したその日に1行足す', '後ADは契約のあとに入るお金なので、契約した時点で「ADの金額」と「入金予定日」を入れておくと、忘れません。'),
        ('請求書を送ったら日付を入れる', '「請求書を送った日」が空で、まだ残りがある案件は、その欄が黄色になり、上の「請求書がまだの件数」に入ります。期限を過ぎてからも黄色のままなので、送り忘れを見つける目印になります。'),
        ('週に1回、赤い案件だけを見る', '「状態」の見出しの▼から「期限を過ぎた」だけを選ぶと、催促が要る案件が残ります。催促した日はメモに残します。'),
        ('一部だけ入ったとき', '「入った額」に、それまでに入った合計を入れます。残りが0になると「入金済み」に変わります。'),
    ], 'https://mieroom.cloud/guide/moushikomi-nyukin.html')
    wb.save(os.path.join(OUT, 'ato-ad-nyukinhyo.xlsx'))


# ---------------------------------------------------------------- 3. 売上管理表
def uriage():
    wb = book('賃貸仲介の売上管理表')
    ws = wb.active
    ws.title = '売上の明細'
    lists = settings(wb, [
        ('担当者', STAFF, '担当者の名前'),
        ('店舗', ['本店', '駅前店'], '1店舗だけなら1つでかまいません'),
        ('区分', ['仲介手数料', 'AD（広告料）', '付帯', 'その他'], '売上の種類'),
        ('状態', ['見込み', '確定'], '集計に使うので、言葉を変えないでください'),
    ])
    cols = [
        ('No', 5, 'no', '=IF(B#="","",ROW()-7)'), ('入金日\n（見込みは予定日）', 19, 'date', None), ('店舗', 10, 'list', lists['店舗']), ('担当者', 10, 'list', lists['担当者']),
        ('お客様名', 14, 'text', None), ('物件名・部屋番号', 24, 'text', None), ('区分', 15, 'list', lists['区分']), ('金額', 13, 'yen', None), ('状態', 10, 'list', lists['状態']), ('メモ', 30, 'text', None),
    ]
    raw = [
        (10, 6, '本店', '佐藤', '見本 一郎', 0, 74800, '確定'), (10, 15, '本店', '鈴木', '見本 二子', 1, 110000, '確定'), (10, 22, '駅前店', '田中', '見本 三郎', 0, 39600, '確定'),
        (11, 4, '駅前店', '田中', '見本 三郎', 1, 72000, '確定'), (11, 12, '本店', '佐藤', '見本 六花', 0, 107800, '確定'), (11, 20, '本店', '佐藤', '見本 六花', 2, 16500, '確定'),
        (12, 8, '本店', '鈴木', '見本 七海', 0, 60500, '確定'), (12, 18, '駅前店', '田中', '見本 八雲', 0, 88000, '確定'), (12, 28, '本店', '鈴木', '見本 七海', 1, 110000, '見込み'),
    ]
    kinds = ['仲介手数料', 'AD（広告料）', '付帯']
    s = [[None, D(2026, m, d), sh, st, nm, '見本マンション', kinds[k], y, stt, '見本の行です' if i == 0 else None] for i, (m, d, sh, st, nm, k, y, stt) in enumerate(raw)]
    table(ws, cols, s)
    page(ws, rows=f'{FIRST - 1}:{FIRST - 1}')
    title(ws, '賃貸仲介の売上の明細', '入ったお金（確定）と、これから入るお金（見込み）を分けて記録します。「月別まとめ」「担当別まとめ」は自動で計算されます')
    B, H, I = (f'$B${FIRST}:$B${LAST}', f'$H${FIRST}:$H${LAST}', f'$I${FIRST}:$I${LAST}')
    kpi(ws, [(2, '確定した売上（全部）', f'=SUMIFS({H},{I},"確定")', YEN), (5, '見込みの売上（全部）', f'=SUMIFS({H},{I},"見込み")', YEN),
             (8, '予定日を過ぎた見込み', f'=SUMIFS({H},{I},"見込み",{B},"<"&TODAY())', YEN)])
    paint(ws, 'I', 'J', [('確定', OK_L, OK_D), ('見込み', AMB_L, AMB)])
    ws.freeze_panes = f'C{FIRST}'
    def rng(c): return f'売上の明細!${c}${FIRST}:${c}${LAST}'

    g = wb.create_sheet('月別まとめ', 0)
    page(g)
    title(g, '賃貸仲介の売上管理表（月別）', '黄色のセルに年と目標を入れると、1年分の確定・見込み・達成率が出ます')
    put(g, 'A3', '集計する年', f(10.5, True))
    put(g, 'B3', 2026, f(13, True), INPUT, '0"年"', Alignment(horizontal='center', vertical='center'), box=True)
    for i, (h, w) in enumerate([('月', 12), ('確定', 15), ('見込み', 15), ('確定＋見込み', 16), ('目標', 15), ('達成率\n（対 目標）', 14), ('目標まで', 15)], 1):
        put(g, f'{L(i)}5', h, f(10.5, True, 'FFFFFF'), GREEN, box=True, al=Alignment(horizontal='center', vertical='center', wrap_text=True))
        g.column_dimensions[L(i)].width = w
    g.row_dimensions[5].height = 34
    for m in range(1, 13):
        r = 5 + m
        put(g, f'A{r}', m, f(10.5, True), fmt='0"月"', box=True, al=Alignment(horizontal='center', vertical='center'))
        span = f'{rng("B")},">="&DATE($B$3,$A{r},1),{rng("B")},"<"&EDATE(DATE($B$3,$A{r},1),1)'
        put(g, f'B{r}', f'=SUMIFS({rng("H")},{rng("I")},"確定",{span})', bg=GREY, fmt=YEN, box=True)
        put(g, f'C{r}', f'=SUMIFS({rng("H")},{rng("I")},"見込み",{span})', bg=GREY, fmt=YEN, box=True)
        put(g, f'D{r}', f'=B{r}+C{r}', bg=GREY, fmt=YEN, box=True)
        put(g, f'E{r}', 250000 if m >= 10 else None, bg=INPUT, fmt=YEN, box=True)
        put(g, f'F{r}', f'=IF(N(E{r})=0,"",B{r}/E{r})', bg=GREY, fmt='0%', box=True)
        put(g, f'G{r}', f'=IF(N(E{r})=0,"",MAX(E{r}-B{r},0))', bg=GREY, fmt=YEN, box=True)
    put(g, 'A18', '合計', f(10.5, True), GREEN_L, box=True, al=Alignment(horizontal='center', vertical='center'))
    for c in 'BCDE':
        put(g, f'{c}18', f'=SUM({c}6:{c}17)', f(10.5, True), GREEN_L, YEN, box=True)
    put(g, 'F18', '=IF(N(E18)=0,"",SUMIF(E6:E17,">0",B6:B17)/E18)', f(10.5, True), GREEN_L, '0%', box=True)
    put(g, 'G18', '=IF(N(E18)=0,"",MAX(E18-SUMIF(E6:E17,">0",B6:B17),0))', f(10.5, True), GREEN_L, YEN, box=True)
    bar = BarChart()
    bar.type, bar.grouping, bar.overlap, bar.gapWidth = 'col', 'stacked', 100, 60
    bar.add_data(Reference(g, min_col=2, max_col=3, min_row=5, max_row=17), titles_from_data=True)
    bar.set_categories(Reference(g, min_col=1, min_row=6, max_row=17))
    bar.series[0].graphicalProperties.solidFill, bar.series[1].graphicalProperties.solidFill = GREEN, 'A9DCC8'
    line = LineChart()
    line.add_data(Reference(g, min_col=5, min_row=5, max_row=17), titles_from_data=True)
    line.series[0].graphicalProperties.line.solidFill, line.series[0].graphicalProperties.line.width = 'E07A5F', 28000
    bar += line
    bar.title, bar.height, bar.width, bar.legend.position = '月ごとの売上（確定・見込み）と目標', 9.4, 18.2, 'r'
    bar.title.overlay = bar.legend.overlay = False
    bar.y_axis.numFmt, bar.y_axis.delete, bar.x_axis.delete = '#,##0', False, False
    g.add_chart(bar, 'A20')

    t = wb.create_sheet('担当別まとめ', 1)
    page(t)
    title(t, '担当別・店舗別・区分別のまとめ', '黄色のセルの月を変えると、その月の数字に切り替わります。目標は担当者ごとに入れられます')
    put(t, 'A3', '集計する月', f(10.5, True))
    put(t, 'B3', D(2026, 12, 1), f(12, True), INPUT, 'yyyy"年"m"月"', Alignment(horizontal='center', vertical='center'), box=True)
    span = f'{rng("B")},">="&$B$3,{rng("B")},"<"&EDATE($B$3,1)'
    def rf(key, goal):
        def h(r):
            a = [f'SUMIFS({rng("H")},{rng("I")},"確定",{rng(key)},$A{r},{span})', f'SUMIFS({rng("H")},{rng("I")},"見込み",{rng(key)},$A{r},{span})', f'B{r}+C{r}']
            return a + ([None, f'IF(N(E{r})=0,"",B{r}/E{r})'] if goal else [])
        return h
    nxt = summary(t, 5, '担当者別', lists['担当者'], ['担当者', '確定', '見込み', '確定＋見込み', '目標（入力）', '達成率'], rf('D', True), [YEN, YEN, YEN, YEN, '0%'], [20, 16, 15, 16, 15, 11], total_skip=(6,))
    for r in range(7, 27):
        t[f'E{r}'].fill = fill(INPUT)
        t[f'E{r}'].value = {7: 80000, 8: 80000, 9: 90000}.get(r)
    nxt = summary(t, nxt, '店舗別', lists['店舗'], ['店舗', '確定', '見込み', '確定＋見込み'], rf('C', False), [YEN] * 3, [20, 16, 15, 16])
    summary(t, nxt, '区分別', lists['区分'], ['区分', '確定', '見込み', '確定＋見込み'], rf('G', False), [YEN] * 3, [20, 16, 15, 16])
    howto(wb, COMMON + [
        ('お金の種類ごとに1行ずつ入れる', '1件の契約でも、仲介手数料とADは入る日が違います。行を分けて入れると、どの月にいくら入るかが正しく出ます。'),
        ('入る前は「見込み」、入ったら「確定」', '見込みのときは入金の予定日を、入ったら実際の入金日に書き換えて、状態を「確定」に変えます。'),
        ('月別まとめで年と目標を入れる', '「月別まとめ」の黄色のセルに年と毎月の目標を入れると、達成率と目標までの金額、グラフが出ます。いちばん下の合計の達成率は、目標を入れた月だけを比べた数字です。'),
        ('「予定日を過ぎた見込み」を見る', '「売上の明細」の上の数字です。0でなければ、入金を確かめていない見込みが残っています。'),
    ], 'https://mieroom.cloud/guide/uriage-kanri.html')
    wb.active = 0
    wb.save(os.path.join(OUT, 'uriage-kanrihyo.xlsx'))


# ---------------------------------------------------------------- 4. 反響管理表
def hankyo():
    wb = book('不動産の反響管理表')
    ws = wb.active
    ws.title = '反響管理表'
    lists = settings(wb, [
        ('媒体', MEDIA, 'お客様が最初に見た所'),
        ('担当者', STAFF, '担当者の名前'),
        ('状態', ['未対応', '追客中', '来店予約', '来店済み', '申込', '契約', '他決', '終了'], '「未対応」「他決」「終了」「契約」は集計に使うので、言葉を変えないでください'),
    ])
    cols = [
        ('No', 5, 'no', '=IF(B#="","",ROW()-7)'), ('受付日', 11.5, 'date', None), ('受付時刻', 10, 'time', None), ('媒体', 12, 'list', lists['媒体']), ('担当者', 9, 'list', lists['担当者']),
        ('お客様名', 13, 'text', None), ('問い合わせの物件', 20, 'text', None), ('希望\n（エリア・家賃・時期）', 26, 'text', None), ('最初に\n返した日', 11.5, 'date', None), ('返した\n時刻', 9, 'time', None),
        ('返すまで\n（分）', 11.5, 'calc', '=IF(COUNT(B#,C#,I#,J#)<4,"",IF(I#+J#<B#+C#,"日時を確認",ROUND(((I#+J#)-(B#+C#))*1440,0)))'), ('来店予約日', 11.5, 'date', None), ('来店した日', 11.5, 'date', None), ('申込日', 11.5, 'date', None), ('契約日', 11.5, 'date', None),
        ('状態', 11, 'list', lists['状態']), ('次に\n連絡する日', 11.5, 'date', None), ('メモ', 26, 'text', None),
    ]
    t = dt.time
    s = [
        [None, D(2026, 12, 3), t(10, 12), 'SUUMO', '佐藤', '見本 一郎', '見本マンション 101', '駅から10分・7万円まで・1月', D(2026, 12, 3), t(10, 20), None, D(2026, 12, 6), D(2026, 12, 6), D(2026, 12, 6), D(2026, 12, 14), '契約', None, '見本の行です'],
        [None, D(2026, 12, 7), t(21, 40), 'at home', '鈴木', '見本 二子', '見本ハイツ 205', '2人入居・9万円まで', D(2026, 12, 8), t(10, 5), None, D(2026, 12, 13), D(2026, 12, 13), None, None, '来店済み', D(2026, 12, 24), '見本の行です'],
        [None, D(2026, 12, 12), t(13, 30), "HOME'S", '田中', '見本 三郎', '見本コーポ 302', 'ペット可・3月', D(2026, 12, 12), t(13, 36), None, None, None, None, None, '追客中', D(2026, 12, 23), '見本の行です'],
        [None, D(2026, 12, 20), t(9, 15), '自社サイト', '佐藤', '見本 四季', '見本レジデンス 803', '新築・10万円まで', None, None, None, None, None, None, None, '未対応', None, '見本の行です'],
    ]
    table(ws, cols, s)
    page(ws, rows=f'{FIRST - 1}:{FIRST - 1}')
    title(ws, '不動産の反響管理表', '反響を1件1行で記録して、返信の速さと、来店・申込・契約までの進み具合を見る表です')
    month_cell(ws, 'R4', 'Q4', D(2026, 12, 1))
    c = {x: f'${x}${FIRST}:${x}${LAST}' for x in 'BIKMNOPQ'}
    span = f'{c["B"]},">="&$R$4,{c["B"]},"<"&EDATE($R$4,1)'
    kpi(ws, [
        (2, 'この月の反響（件）', f'=COUNTIFS({span})', '0'),
        (5, '来店した割合', f'=IF(B5=0,"",COUNTIFS({span},{c["M"]},">0")/B5)', '0%'),
        (8, '契約した割合', f'=IF(B5=0,"",COUNTIFS({span},{c["O"]},">0")/B5)', '0%'),
        (10, '返すまでの平均（分）', f'=IFERROR(AVERAGEIFS({c["K"]},{span}),"")', '#,##0'),
        (13, '未対応（全部の月）', f'=COUNTIFS({c["P"]},"未対応")', '0'),
        (15, '連絡日が来た（全部の月）', f'=COUNTIFS({c["Q"]},"<="&TODAY(),{c["P"]},"<>契約",{c["P"]},"<>他決",{c["P"]},"<>終了",{c["Q"]},">0")', '0'),
    ])
    ws.column_dimensions['Q'].width = 15
    paint(ws, 'P', 'R', [('未対応', RED_L, RED), ('契約', OK_L, OK_D), ('申込', OK_L, OK_D), ('来店予約', AMB_L, AMB), ('来店済み', GREEN_L, GREEN), ('他決', 'E6E9E8', '6B7B75'), ('終了', 'E6E9E8', '6B7B75')])
    ws.conditional_formatting.add(f'Q{FIRST}:Q{LAST}', FormulaRule(
        formula=[f'AND($Q{FIRST}<>"",$Q{FIRST}<=TODAY(),$P{FIRST}<>"契約",$P{FIRST}<>"他決",$P{FIRST}<>"終了")'], fill=cfill(RED_L), font=Font(color=RED, bold=True)))
    ws.freeze_panes = f'G{FIRST}'
    g = wb.create_sheet('媒体別まとめ', 1)
    page(g)
    title(g, '媒体別・担当者別のまとめ', '「反響管理表」の右上で選んだ月に受け付けた反響の数字です。広告費（黄色）を入れると、1件あたりの費用が出ます')
    put(g, 'A3', '=反響管理表!R4', f(13, True), fmt='yyyy"年"m"月"', al=Alignment(horizontal='left', vertical='center'))
    def rng(x): return f'反響管理表!${x}${FIRST}:${x}${LAST}'
    sp = f'{rng("B")},">="&反響管理表!$R$4,{rng("B")},"<"&EDATE(反響管理表!$R$4,1)'
    def rf(key, cost):
        def h(r):
            b = f'{sp},{rng(key)},$A{r}'
            a = [f'COUNTIFS({b})', f'COUNTIFS({b},{rng("M")},">0")', f'COUNTIFS({b},{rng("N")},">0")', f'COUNTIFS({b},{rng("O")},">0")', f'IF(B{r}=0,"",C{r}/B{r})', f'IF(B{r}=0,"",E{r}/B{r})']
            return a + ([None, f'IF(OR(N(H{r})=0,B{r}=0),"",H{r}/B{r})', f'IF(OR(N(H{r})=0,E{r}=0),"",H{r}/E{r})'] if cost else [f'IFERROR(AVERAGEIFS({rng("K")},{b}),"")'])
        return h
    base = ['反響', '来店', '申込', '契約', '来店の割合', '契約の割合']
    nxt = summary(g, 5, '媒体別', lists['媒体'], ['媒体'] + base + ['広告費（入力）', '反響1件あたり', '契約1件あたり'], rf('D', True),
                  ['0', '0', '0', '0', '0%', '0%', YEN, YEN, YEN], [20, 10, 10, 10, 10, 12, 12, 15, 15, 15], total_skip=(6, 7, 9, 10))
    for r in range(7, 27):
        g[f'H{r}'].fill = fill(INPUT)
    summary(g, nxt, '担当者別', lists['担当者'], ['担当者'] + base + ['返すまでの平均（分）'], rf('E', False), ['0', '0', '0', '0', '0%', '0%', '#,##0'], [20, 10, 10, 10, 10, 12, 12, 15], total_skip=(6, 7, 8))
    howto(wb, COMMON + [
        ('反響が来たら、まず1行足す', '受付日・時刻・媒体を先に入れて、状態を「未対応」にします。返信したら「最初に返した日」と時刻を入れます。受付と返信の、日付と時刻の4つがそろうと、返すまでの分数が自動で出ます。'),
        ('次に連絡する日を必ず入れる', '日付が来ると赤くなります。契約・他決・終了にした行は赤くなりません。'),
        ('来店・申込・契約は日付で残す', '日付が入っている件数を数えて、割合を出しています。状態だけを変えても、割合には入りません。'),
        ('月が変わったら右上の月を変える', '黄色のセルにその月の1日を入れると、上の数字と「媒体別まとめ」が切り替わります（「未対応」と「連絡日が来た」は、いつも全部の月の件数です）。広告費は月ごとに入れ直してください。'),
    ], 'https://mieroom.cloud/guide/hankyo-bunseki.html')
    wb.save(os.path.join(OUT, 'hankyo-kanrihyo.xlsx'))


# ---------------------------------------------------------------- 5. 来店アンケート
def enquete():
    wb = book('賃貸仲介の来店アンケート')
    ws = wb.active
    ws.title = '来店アンケート'
    page(ws, landscape=False)
    ws.page_setup.fitToHeight = 1
    ws.print_options.horizontalCentered = True
    for i in range(1, 13):
        ws.column_dimensions[L(i)].width = 8.4
    def line(r, label, body, h=25, size=10.5):
        ws.merge_cells(f'A{r}:C{r}')
        ws.merge_cells(f'D{r}:L{r}')
        for i in range(1, 13):
            ws.cell(r, i).border = BOX
        put(ws, f'A{r}', label, f(10.5, True), GREEN_L, box=True, al=Alignment(vertical='center', wrap_text=True, indent=1))
        put(ws, f'D{r}', body, f(size), box=True, al=Alignment(vertical='center', wrap_text=True, indent=1))
        ws.row_dimensions[r].height = h
    def sec(r, t):
        ws.merge_cells(f'A{r}:L{r}')
        put(ws, f'A{r}', t, f(11, True, 'FFFFFF'), GREEN, al=Alignment(vertical='center', indent=1))
        ws.row_dimensions[r].height = 21
    ws.merge_cells('A1:H1')
    ws.merge_cells('I1:L1')
    put(ws, 'A1', 'お部屋探しアンケート', f(19, True, GREEN))
    put(ws, 'I1', 'ご来店日　　　　年　　月　　日', f(10), al=Alignment(horizontal='right', vertical='center'))
    ws.row_dimensions[1].height = 34
    ws.merge_cells('A2:L2')
    put(ws, 'A2', 'ご来店ありがとうございます。わかる所だけでかまいませんので、ご記入ください。', f(10, color='55665F'))
    ws.row_dimensions[2].height = 20
    sec(3, 'お客様について')
    line(4, 'お名前（ふりがな）', '')
    line(5, 'お電話番号', '')
    line(6, 'メールアドレス', '')
    line(7, 'ご連絡の方法', '□ 電話　　□ メール　　□ LINE　　□ SMS\nつながりやすい時間（　　　　　時ごろ）', 40)
    line(8, '住む方', '□ お一人　　□ ご夫婦・カップル\n□ ご家族（　　　人）　　□ ルームシェア（　　　人）', 40)
    sec(9, 'ご希望の条件')
    line(10, 'エリア・駅', '第1希望（　　　　　　　　　）　第2希望（　　　　　　　　　）　□ 相談したい')
    line(11, '駅からの時間', '□ 5分以内　　□ 10分以内　　□ 15分以内　　□ バスも可　　□ こだわらない')
    line(12, '家賃（管理費込み）', '（　　　　　　　）円まで　　／　無理なく払える上限（　　　　　　　）円')
    line(13, '最初にかかる費用', '□ 決めていない　　□（　　　　　　　）円くらいまで　　□ できるだけ抑えたい')
    line(14, '間取り', '□ 1R・1K　　□ 1DK・1LDK　　□ 2K・2DK　　□ 2LDK　　□ 3LDK以上')
    line(15, '入居の時期', '□ すぐ　　□ 1か月以内　　□（　　　）月ごろ　　□ いい部屋があれば')
    line(16, 'ゆずれない条件\n（3つまで○）', 'バス・トイレ別　／　2階以上　／　室内洗濯機置場　／　独立洗面台\nオートロック　／　エアコン　／　宅配ボックス　／　駐車場　／　駐輪場\nペット可　／　インターネット無料　／　築年数（　　　年以内）', 66)
    line(17, 'ペット・楽器・車', '□ ペット（種類：　　　　　　　）　　□ 楽器（　　　　　　　）\n□ 車（　　台）　　□ バイク（　　台）', 40)
    sec(18, 'お部屋探しの状況')
    line(19, '引っ越しの理由', '□ 就職・転勤　　□ 進学　　□ 結婚・同居　　□ 更新の時期\n□ 今の部屋への不満　　□ その他（　　　　　　　　　）', 40)
    line(20, 'お探しの状況', '□ 今日がはじめて　　□ 何件か見た　　□ ほかの店でも相談中\n□ 気になる部屋がある（　　　　　　　　　　　　）', 40)
    line(21, '当店を知ったきっかけ', '□ SUUMO　　□ HOME\'S　　□ at home　　□ ホームページ\n□ Googleマップ　　□ SNS　　□ 紹介　　□ 看板', 40)
    line(22, 'そのほか\nご要望・ご質問', '', 56)
    ws.merge_cells('A23:L23')
    put(ws, 'A23', 'ご記入いただいた個人情報は、お部屋のご紹介と、お部屋探しに関するご連絡のために使います。', f(9, color='55665F'), al=Alignment(vertical='center', wrap_text=True))
    ws.row_dimensions[23].height = 20
    ws.merge_cells('A24:L24')
    put(ws, 'A24', '□ 上の内容に同意します　　　　　ご署名（　　　　　　　　　　　　　　　　　）', f(10.5, True), al=Alignment(vertical='center'))
    ws.row_dimensions[24].height = 26
    ws.merge_cells('A25:L25')
    put(ws, 'A25', '店名：〇〇不動産　　　担当：', f(10), al=Alignment(vertical='center', horizontal='right'))
    ws.row_dimensions[25].height = 22
    ws.print_area = 'A1:L25'

    n = wb.create_sheet('スタッフ用メモ')
    page(n, landscape=False)
    n.page_setup.fitToHeight = 1
    n.column_dimensions['A'].width = 26
    n.column_dimensions['B'].width = 74
    title(n, '聞き取りメモ（スタッフ用）', 'アンケートの答えをもとに、接客中に聞いておくことの一覧です。お客様には渡しません')
    rows = [('条件に順番をつける', 'ゆずれない条件を1番から3番まで。ゆずってもよい条件はどれか'), ('家賃の上限の理由', '会社の補助・今の家賃・ほかに毎月かかるお金'), ('決める人', 'ご本人だけで決められるか。ご家族や会社の確認が要るか'),
            ('時期の理由', '今の部屋の退去の連絡をいつまでに出すか。入社日・入学日'), ('ほかの店の状況', 'どの部屋を見たか。良かった所・気になった所'), ('今日ご案内する部屋', '1件目／2件目／3件目'),
            ('お部屋を見た反応', '良かった所・気になった所を、お客様の言葉のまま'), ('次の約束', '次に連絡する日と方法。送る物件の条件'), ('担当・来店日', '')]
    for i, (a, b) in enumerate(rows):
        r = 4 + i * 2
        put(n, f'A{r}', a, f(11, True), GREEN_L, box=True, al=Alignment(vertical='center', indent=1))
        put(n, f'B{r}', b, f(9.5, color='6B7B75'), box=True, al=Alignment(vertical='center', indent=1))
        n.merge_cells(f'A{r + 1}:B{r + 1}')
        for col in 'AB':
            n[f'{col}{r + 1}'].border = BOX
        n.row_dimensions[r].height, n.row_dimensions[r + 1].height = 22, 40
    howto(wb, [
        ('店名を書き換える', '「来店アンケート」の右下の「〇〇不動産」を自分の店の名前に変えて、A4の縦で印刷します。1枚に収まる設定にしてあります。'),
        ('個人情報の使い道を、自分の店の決まりに合わせる', '下の「個人情報は〜のために使います」の文は、自社のプライバシーポリシーに書いてある使い道と同じ内容に直してください。'),
        ('聞く項目を増やしすぎない', '書く量が多いと、途中で空欄が増えます。足りない所は、スタッフ用メモを見ながら会話で聞くほうが、理由まで分かります。'),
        ('書いてもらったら、その日のうちに記録する', '紙のままにすると、追客のときに探せません。反響管理表や接客管理表に、希望と次に連絡する日を写しておきます。'),
    ], 'https://mieroom.cloud/guide/form-torikomi.html')
    wb.save(os.path.join(OUT, 'raiten-enquete.xlsx'))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for fn in (moushikomi, goad, uriage, hankyo, enquete):
        fn()
        print('作りました:', fn.__name__)
