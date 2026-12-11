"""Build the static demonstration PDF from the same JSON as the website import."""
import json
from pathlib import Path
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4

root = Path(__file__).resolve().parents[2]
data = json.loads((root / 'content/demo-v2/content.json').read_text())
pdfmetrics.registerFont(TTFont('Inter', str(root / 'frontend/public/fonts/Inter.ttf')))
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyRu', fontName='Inter', fontSize=9, leading=14, textColor=HexColor('#123035')))
styles.add(ParagraphStyle(name='HeadingRu', parent=styles['BodyRu'], fontSize=18, leading=24, spaceAfter=15))
styles.add(ParagraphStyle(name='WhiteRu', parent=styles['BodyRu'], textColor=white))
doc = SimpleDocTemplate(str(root / 'backend/assets/documents/price-list-demo.pdf'), pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=40)
story=[]
for index,category in enumerate(data['priceCategories']):
    if index: story.append(PageBreak())
    story += [Paragraph('Dental Yar', styles['HeadingRu']), Paragraph('Демонстрационный прайс · 19 ноября 2026', styles['BodyRu']), Spacer(1,16), Paragraph(category['name'], styles['HeadingRu'])]
    rows=[[Paragraph(v,styles['WhiteRu']) for v in ['Услуга','Стоимость','Расчёт']]]
    for service in category['services']:
        price=(service['prefix']+' ' if service['prefix'] else '')+f"{service['price']:,}".replace(',',' ')+' ₽'
        rows.append([Paragraph(service['name'],styles['BodyRu']),Paragraph(price,styles['BodyRu']),Paragraph(service['unit'],styles['BodyRu'])])
    table=Table(rows,colWidths=[303,100,120],repeatRows=1)
    table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),HexColor('#123035')),('BACKGROUND',(0,1),(-1,-1),HexColor('#f0f7f3')),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),12),('BOTTOMPADDING',(0,0),(-1,-1),12)]))
    story += [table,Spacer(1,20),Paragraph('Суммы придуманы для демонстрации сайта и не являются утверждённым прайсом клиники. Пометка «от» означает начальную стоимость. Окончательный состав лечения обсуждается после осмотра.',styles['BodyRu']),Spacer(1,10),Paragraph('Имплантация: хирургический этап и коронка оплачиваются отдельно. Ортодонтия: коррекции и ретейнер не входят в установку брекет-системы.',styles['BodyRu'])]
def footer(canvas,doc):
    canvas.setFont('Inter',8);canvas.setFillColor(HexColor('#557578'));canvas.drawString(36,22,'Dental Yar · Демонстрационные материалы');canvas.drawRightString(A4[0]-36,22,str(doc.page))
doc.build(story,onFirstPage=footer,onLaterPages=footer)
