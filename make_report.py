"""
Traffic Management System (TMS) — Academic Project Report Generator
Generates the complete A4 PDF report using ReportLab with automatic Index/TOC numbering.
"""

import os
import shutil
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Preformatted,
)
from reportlab.platypus.tableofcontents import TableOfContents

NAVY = colors.HexColor('#1B2A41')
SLATE = colors.HexColor('#5A6B7D')
BORDER = colors.HexColor('#DDE3EA')
CODE_BG = colors.HexColor('#F8FAFC')
TABLE_ALT = colors.HexColor('#F4F6F8')
AMBER_BG = colors.HexColor('#FFFBEB')
AMBER_BORDER = colors.HexColor('#F4B41A')


class TMSReportDocTemplate(BaseDocTemplate):
    def __init__(self, filename, **kw):
        super().__init__(filename, **kw)
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id='normal')
        self.addPageTemplates([
            PageTemplate(id='FrontMatter', frames=frame, onPage=self._draw_front_page),
            PageTemplate(id='MainBody', frames=frame, onPage=self._draw_body_page),
        ])

    def _draw_front_page(self, canvas, doc):
        pass

    def _draw_body_page(self, canvas, doc):
        canvas.saveState()
        canvas.setFont('Times-Italic', 9)
        canvas.setFillColor(SLATE)
        canvas.drawString(doc.leftMargin, 28, 'Traffic Management System - Project Report')
        canvas.drawRightString(A4[0] - doc.rightMargin, 28, str(doc.page))
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph):
            text = flowable.getPlainText()
            style = flowable.style.name
            if style in ('ChapterHeading', 'FrontHeading', 'RefHeading'):
                self.notify('TOCEntry', (0, text, self.page))
            elif style == 'SectionHeading':
                self.notify('TOCEntry', (1, text, self.page))


def build_styles():
    return {
        'CoverBold14': ParagraphStyle('CoverBold14', fontName='Times-Bold', fontSize=14, leading=20, alignment=TA_CENTER, textColor=colors.black),
        'CoverRoman12': ParagraphStyle('CoverRoman12', fontName='Times-Roman', fontSize=12, leading=18, alignment=TA_CENTER, textColor=colors.black),
        'CoverTitle': ParagraphStyle('CoverTitle', fontName='Times-Bold', fontSize=20, leading=26, alignment=TA_CENTER, textColor=colors.black),
        'CoverBold12Center': ParagraphStyle('CoverBold12Center', fontName='Times-Bold', fontSize=12, leading=18, alignment=TA_CENTER, textColor=colors.black),
        'FrontHeading': ParagraphStyle('FrontHeading', fontName='Times-Bold', fontSize=18, leading=24, alignment=TA_CENTER, textColor=NAVY, spaceAfter=18),
        'ChapterHeading': ParagraphStyle('ChapterHeading', fontName='Times-Bold', fontSize=18, leading=24, alignment=TA_CENTER, textColor=NAVY, spaceAfter=12),
        'RefHeading': ParagraphStyle('RefHeading', fontName='Times-Bold', fontSize=18, leading=24, alignment=TA_LEFT, textColor=NAVY, spaceAfter=14),
        'SectionHeading': ParagraphStyle('SectionHeading', fontName='Times-Bold', fontSize=15, leading=20, alignment=TA_LEFT, textColor=NAVY, spaceBefore=10, spaceAfter=8),
        'SubHeading': ParagraphStyle('SubHeading', fontName='Times-Bold', fontSize=13, leading=18, alignment=TA_LEFT, textColor=colors.black, spaceBefore=8, spaceAfter=4),
        'Body': ParagraphStyle('Body', fontName='Times-Roman', fontSize=12, leading=18, alignment=TA_JUSTIFY, textColor=colors.black, spaceAfter=6),
        'BodyLeft': ParagraphStyle('BodyLeft', fontName='Times-Roman', fontSize=12, leading=18, alignment=TA_LEFT, textColor=colors.black, spaceAfter=6),
        'Bullet': ParagraphStyle('Bullet', fontName='Times-Roman', fontSize=12, leading=18, alignment=TA_LEFT, leftIndent=18, firstLineIndent=-12, textColor=colors.black, spaceAfter=4),
        'Caption': ParagraphStyle('Caption', fontName='Times-Italic', fontSize=10.5, leading=14, alignment=TA_CENTER, textColor=SLATE, spaceBefore=4, spaceAfter=12),
        'Code': ParagraphStyle('Code', fontName='Courier', fontSize=8.4, leading=11.0, alignment=TA_LEFT, textColor=NAVY),
        'CellText': ParagraphStyle('CellText', fontName='Times-Roman', fontSize=10.5, leading=14, alignment=TA_LEFT, textColor=colors.black),
        'CellBold': ParagraphStyle('CellBold', fontName='Times-Bold', fontSize=10.5, leading=14, alignment=TA_LEFT, textColor=colors.black),
        'CellHeader': ParagraphStyle('CellHeader', fontName='Times-Bold', fontSize=10.5, leading=14, alignment=TA_LEFT, textColor=colors.white),
        'SignLeft': ParagraphStyle('SignLeft', fontName='Times-Bold', fontSize=12, leading=16, alignment=TA_LEFT, textColor=colors.black),
        'SignRight': ParagraphStyle('SignRight', fontName='Times-Bold', fontSize=12, leading=16, alignment=TA_RIGHT, textColor=colors.black),
        'SignSubLeft': ParagraphStyle('SignSubLeft', fontName='Times-Roman', fontSize=11, leading=15, alignment=TA_LEFT, textColor=colors.black),
        'SignSubRight': ParagraphStyle('SignSubRight', fontName='Times-Roman', fontSize=11, leading=15, alignment=TA_RIGHT, textColor=colors.black),
    }


def make_code_block(code_str, styles):
    t = Table([[Preformatted(code_str.strip('\n'), styles['Code'])]], colWidths=[455])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), CODE_BG),
        ('BOX', (0, 0), (-1, -1), 0.75, BORDER),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    return t


def make_styled_table(headers, rows, col_widths, styles):
    data = [[Paragraph(h, styles['CellHeader']) for h in headers]]
    for row in rows:
        data.append([Paragraph(str(cell), styles['CellText']) for cell in row])
    tbl = Table(data, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), NAVY),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TABLE_ALT]),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 7),
        ('RIGHTPADDING', (0, 0), (-1, -1), 7),
    ]))
    return tbl


def bullet(text, styles):
    return Paragraph(f'&bull;  {text}', styles['Bullet'])


def build_report(output_path):
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    doc = TMSReportDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=70,
        rightMargin=70,
        topMargin=68,
        bottomMargin=62,
        title='Traffic Management System - Project Report',
        author='Tanishq Kaur, Prithak Khobragade, Shiwang Dewangan',
    )
    styles = build_styles()
    story = []

    # ==================== PAGE 1: COVER ====================
    story.append(Spacer(1, 45))
    story.append(Paragraph('A Project Report', styles['CoverBold14']))
    story.append(Spacer(1, 6))
    story.append(Paragraph('On', styles['CoverRoman12']))
    story.append(Spacer(1, 16))
    story.append(Paragraph('TRAFFIC MANAGEMENT SYSTEM', styles['CoverTitle']))
    story.append(Spacer(1, 8))
    story.append(Paragraph('A Full-Stack Web Application using Node.js, Express, MySQL, React and Tailwind CSS', styles['CoverRoman12']))
    story.append(Spacer(1, 24))
    story.append(Paragraph('Submitted to', styles['CoverRoman12']))
    story.append(Paragraph('CHHATTISGARH SHRI SHANKARACHARYA TECHNICAL CAMPUS', styles['CoverBold12Center']))
    story.append(Paragraph('Bachelor of Technology', styles['CoverBold12Center']))
    story.append(Paragraph('in', styles['CoverRoman12']))
    story.append(Paragraph('Computer Science &amp; Engineering, specialization in Artificial Intelligence', styles['CoverRoman12']))
    story.append(Spacer(1, 20))
    story.append(Paragraph('By', styles['CoverRoman12']))
    story.append(Paragraph('<b>Tanishq Kaur</b> (242505070042)', styles['CoverRoman12']))
    story.append(Paragraph('<b>Prithak Khobragade</b> (242505070033)', styles['CoverRoman12']))
    story.append(Paragraph('<b>Shiwang Dewangan</b> (242505070038)', styles['CoverRoman12']))
    story.append(Spacer(1, 20))
    story.append(Paragraph('Under the Guidance of', styles['CoverRoman12']))
    story.append(Paragraph('<b>Mrs. Monika Vishwakarma</b>, Assistant Professor', styles['CoverRoman12']))
    story.append(Spacer(1, 20))
    story.append(Paragraph('Department of Computer Science Engineering (AI)', styles['CoverRoman12']))
    story.append(Paragraph('Shri Shankaracharya Technical Campus, Junwani, Bhilai', styles['CoverRoman12']))
    story.append(Paragraph('Affiliated to Chhattisgarh Swami Vivekanand Technical University (CSVTU), Bhilai (C.G.)', styles['CoverRoman12']))
    story.append(PageBreak())

    # ==================== PAGE 2: DECLARATION ====================
    story.append(Spacer(1, 24))
    story.append(Paragraph('DECLARATION', styles['FrontHeading']))
    story.append(Spacer(1, 12))
    story.append(Paragraph(
        'We hereby declare that the project entitled "Traffic Management System" submitted in partial '
        'fulfillment of the requirements for the award of the degree of Bachelor of Technology in '
        'Computer Science &amp; Engineering (Artificial Intelligence) is an original work carried out by us '
        'under the guidance of Mrs. Monika Vishwakarma, Assistant Professor, Department of Computer '
        'Science &amp; Engineering (AI), Shri Shankaracharya Technical Campus, Bhilai.',
        styles['Body'],
    ))
    story.append(Spacer(1, 10))
    story.append(Paragraph(
        'We assert that the statements made and conclusions drawn are an outcome of the project work. '
        'To the best of our knowledge and belief, the report does not contain any part of any work which '
        'has been submitted for the award of any other degree, diploma or certificate in this university '
        'or any other university.',
        styles['Body'],
    ))
    story.append(Spacer(1, 48))
    decl_tbl = Table([
        ['Tanishq Kaur', '242505070042'],
        ['Prithak Khobragade', '242505070033'],
        ['Shiwang Dewangan', '242505070038'],
    ], colWidths=[240, 180])
    decl_tbl.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Times-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(decl_tbl)
    story.append(PageBreak())

    # ==================== PAGE 3: CERTIFICATE ====================
    story.append(Spacer(1, 24))
    story.append(Paragraph('CERTIFICATE', styles['FrontHeading']))
    story.append(Spacer(1, 10))
    story.append(Paragraph(
        'This is to certify that the project report entitled "Traffic Management System" is an outcome '
        'of the project work carried out by Tanishq Kaur (Roll No. 242505070042), Prithak Khobragade '
        '(Roll No. 242505070033) and Shiwang Dewangan (Roll No. 242505070038) under my guidance '
        'and supervision for the award of the Degree of Bachelor of Technology in Computer Science '
        '&amp; Engineering (Artificial Intelligence) of Shri Shankaracharya Technical Campus (SSTC), '
        'affiliated to Chhattisgarh Swami Vivekanand Technical University (CSVTU), Bhilai (C.G.).',
        styles['Body'],
    ))
    story.append(Spacer(1, 10))
    story.append(Paragraph('To the best of my knowledge the report:', styles['BodyLeft']))
    story.append(bullet('Embodies the work of the candidate himself/herself.', styles))
    story.append(bullet('Has duly been completed.', styles))
    story.append(bullet('Fulfils the requirements of the Ordinance relating to the BE degree of the University and is up to the desired standard for the purpose for which it is submitted.', styles))
    story.append(Spacer(1, 56))
    sig_tbl = Table([
        ['____________________________', '____________________________'],
        [Paragraph('<b>Dr. Samta Gajbhiye</b>', styles['SignLeft']), Paragraph('<b>Mrs. Monika Vishwakarma</b>', styles['SignRight'])],
        [Paragraph('Professor, HOD CSE (Specialization)', styles['SignSubLeft']), Paragraph('Assistant Professor (CSE-AI)', styles['SignSubRight'])],
        [Paragraph('(Signature of HOD with seal)', styles['SignSubLeft']), Paragraph('(Signature of the Guide)', styles['SignSubRight'])],
    ], colWidths=[225, 225])
    sig_tbl.setStyle(TableStyle([
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
    ]))
    story.append(sig_tbl)
    story.append(Spacer(1, 24))
    story.append(Paragraph('The project work mentioned above is hereby recommended and forwarded for examination and evaluation.', styles['Body']))
    story.append(Spacer(1, 18))
    story.append(Paragraph('Date: ____________________', styles['BodyLeft']))
    story.append(PageBreak())

    # ==================== PAGE 4: EXAMINERS ====================
    story.append(Spacer(1, 24))
    story.append(Paragraph('CERTIFICATE BY THE EXAMINERS', styles['FrontHeading']))
    story.append(Spacer(1, 14))
    story.append(Paragraph(
        'This is to certify that the project work entitled "Traffic Management System" submitted by '
        'Tanishq Kaur (242505070042), Prithak Khobragade (242505070033) and Shiwang Dewangan '
        '(242505070038) has been examined by the undersigned as a part of the examination for the '
        'award of the Bachelor of Technology degree in Computer Science &amp; Engineering (Artificial '
        'Intelligence) of Chhattisgarh Swami Vivekanand Technical University, Bhilai.',
        styles['Body'],
    ))
    story.append(Spacer(1, 72))
    ex_tbl = Table([
        ['Internal Examiner', 'External Examiner'],
        ['Date: ____________', 'Date: ____________'],
    ], colWidths=[225, 225])
    ex_tbl.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Times-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(ex_tbl)
    story.append(PageBreak())

    # ==================== PAGE 5: ACKNOWLEDGEMENT ====================
    story.append(Spacer(1, 24))
    story.append(Paragraph('ACKNOWLEDGEMENT', styles['FrontHeading']))
    story.append(Spacer(1, 10))
    story.append(Paragraph(
        'We would like to express our deep gratitude to our project guide Mrs. Monika Vishwakarma, '
        'Assistant Professor, for her constant guidance, support, helpful solutions and valuable '
        'comments throughout the project. Her experience helped us move past the difficult phases of '
        'design and implementation.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'Working on this project was a great learning experience. There were moments of anxiety when '
        'we could not solve a problem for several days, but we enjoyed every part of the process and are '
        'thankful to everyone who supported us during this period.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'We thank the Head of the Department, Dr. Samta Gajbhiye, and all the faculty members of the '
        'Department of Computer Science &amp; Engineering for providing an educational environment and '
        'for their cooperation. We are also grateful to the college management, Shri I.P. Mishra '
        '(Chairman, Shri Gangajali Education Society, Bhilai), Mrs. Jaya Mishra (President, Shri '
        'Gangajali Education Society, Bhilai) and Dr. P.B. Deshmukh (Director, SSTC), for their support.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'Finally, we thank everyone who helped us with learning resources, tools and other amenities '
        'that made the development of this project possible.',
        styles['Body'],
    ))
    story.append(Spacer(1, 14))
    story.append(Paragraph('<b>Submitted By</b>', styles['BodyLeft']))
    story.append(bullet('Tanishq Kaur', styles))
    story.append(bullet('Prithak Khobragade', styles))
    story.append(bullet('Shiwang Dewangan', styles))

    # ==================== PAGE 6+: INDEX / TOC (Body Template) ====================
    story.append(NextPageTemplate('MainBody'))
    story.append(PageBreak())
    story.append(Paragraph('INDEX', styles['FrontHeading']))

    toc = TableOfContents()
    toc.dotsMinLevel = 0
    toc.levelStyles = [
        ParagraphStyle('TOCHeading0', fontName='Times-Bold', fontSize=11.5, leading=15, leftIndent=0, firstLineIndent=0, spaceBefore=3, spaceAfter=1, textColor=colors.black),
        ParagraphStyle('TOCHeading1', fontName='Times-Roman', fontSize=11.0, leading=14, leftIndent=18, firstLineIndent=0, spaceBefore=1, spaceAfter=1, textColor=colors.black),
    ]
    story.append(toc)
    story.append(PageBreak())

    # ==================== CHAPTER 1: INTRODUCTION ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 1: <br/>INTRODUCTION', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('1.1 Introduction', styles['SectionHeading']))
    story.append(Paragraph(
        'Traffic management plays a central role in road safety, smooth traffic flow and the reduction '
        'of accidents. As the number of vehicles increases, manual methods of maintaining traffic records '
        'and challans become slow, inconsistent and difficult to audit. Paper-based documentation often '
        'leads to data redundancy, misplaced records, human error and delays in processing violations.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'The Traffic Management System (TMS) is a web-based application that automates traffic '
        'administration. It gives authorized traffic officers and administrators one secure platform to '
        'register vehicles, record traffic violations, generate digital challans automatically, update '
        'payment status and monitor traffic-related information. All records are stored in a MySQL 8.0 '
        'relational database, which keeps data consistent through foreign keys and ACID transactions.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'The application is built with a Node.js 20 and Express 4 REST API on the backend and a React 18 '
        'single-page frontend styled with Tailwind CSS. Framer Motion provides smooth page transitions '
        'and animations, and Recharts renders the dashboard and reports. The platform also integrates '
        'human-in-the-loop AI-assisted tools—license plate scanning, violation categorization, and statistical '
        'anomaly detection—while keeping officers in full control of every record.',
        styles['Body'],
    ))

    story.append(Paragraph('1.2 Scope', styles['SectionHeading']))
    story.append(Paragraph(
        'The system allows authorized users to register, archive, and manage vehicles, record violations against '
        'registered vehicles with optional AI plate scanning and category suggestion, generate challans with fines '
        'calculated on the server, track payment status, and inspect anomaly signals and revenue reports. Access is '
        'controlled by role: administrators have full access, while traffic officers can perform day-to-day field '
        'operations. The modular architecture supports further enhancements such as online payment gateway integration, '
        'SMS/email notifications, a mobile client, and consented feedback-based AI tuning.',
        styles['Body'],
    ))

    story.append(Paragraph('1.3 Problem Statement', styles['SectionHeading']))
    story.append(Paragraph(
        'Managing traffic records manually is time-consuming and error-prone. Maintaining vehicle information, '
        'recording violations, generating challans and tracking payments on paper often results in duplicate '
        'records, delayed processing and difficulty in retrieving information. There is a need for a centralized, '
        'reliable and easy-to-use digital system that enforces business rules consistently and gives administrators '
        'a clear view of enforcement activity and revenue.',
        styles['Body'],
    ))

    story.append(Paragraph('1.4 Objectives', styles['SectionHeading']))
    story.append(bullet('Digitize vehicle registration and maintain a single, unique record per vehicle.', styles))
    story.append(bullet('Record violations and generate challans automatically, with fines calculated by the server.', styles))
    story.append(bullet('Track payments atomically from Unpaid to Paid and store the payment date.', styles))
    story.append(bullet('Provide a live dashboard, reports, audit logs, and statistical anomaly signals for administrators.', styles))
    story.append(bullet('Assist officers with photo plate OCR and violation suggestion under strict human-in-the-loop controls.', styles))
    story.append(bullet('Secure access through role-based authentication, bcrypt-hashed passwords, and CSRF protection.', styles))
    story.append(PageBreak())

    # ==================== CHAPTER 2: SYSTEM SPECIFICATION ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 2: <br/>SYSTEM SPECIFICATION', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('2.1 System Requirements', styles['SectionHeading']))
    story.append(Paragraph('2.1.1 Hardware Requirements', styles['SubHeading']))
    story.append(bullet('Intel Core i3 (3rd generation) processor or later.', styles))
    story.append(bullet('4 GB RAM or higher (8 GB recommended for running the dev server, MySQL and the Vite build together).', styles))
    story.append(bullet('20 GB free disk space.', styles))
    story.append(bullet('Standard keyboard and mouse.', styles))
    story.append(bullet('Monitor with a minimum resolution of 1366 x 768 (mobile layouts also supported down to 360 px width).', styles))
    story.append(bullet('Internet connection for installing npm packages and calling external vision/LLM endpoints when enabled.', styles))

    story.append(Paragraph('2.1.2 Software Requirements', styles['SubHeading']))
    sw_rows = [
        ['Operating system', 'Windows 10/11, Ubuntu 20.04+ or macOS', 'Development and deployment platform'],
        ['Runtime', 'Node.js 20 LTS', 'Runs the Express API server and Vite toolchain'],
        ['Package manager', 'npm', 'Installs server, client, and E2E dependencies'],
        ['Database', 'MySQL Server 8.0+', 'Stores all tables (InnoDB, utf8mb4_unicode_ci)'],
        ['Backend core', 'Express 4, mysql2, express-session, express-mysql-session, bcryptjs, express-validator, helmet, winston', 'REST API, raw SQL pool, sessions, password hashing, validation, logging'],
        ['AI & Image stack', '@google/genai (v3.6.1), multer (v1.4.5-lts.1), sharp (v0.33.5)', 'Vision LLM client, in-memory multipart upload, EXIF strip & pixel checks'],
        ['Frontend core', 'React 18, React Router v6, Vite 5', 'Single-page application and fast bundled builds'],
        ['Styling & UI', 'Tailwind CSS 3, Framer Motion, Recharts, axios, react-hot-toast, lucide-react', 'Responsive light/dark UI, charts, HTTP interceptors, icons'],
        ['Testing & QA', 'Jest, Supertest, Vitest, Testing Library, axe-core, Playwright, ESLint', 'Unit/integration suites, accessibility checks, E2E flow, zero-lint gates'],
        ['Tools & Browsers', 'Visual Studio Code, MySQL Workbench, Chrome / Edge', 'Editing, schema inspection, execution'],
    ]
    story.append(make_styled_table(['Category', 'Software / Tool', 'Version / Purpose'], sw_rows, [90, 175, 190], styles))
    story.append(Spacer(1, 8))

    story.append(Paragraph('2.2 System Features', styles['SectionHeading']))
    story.append(bullet('Secure admin and officer login with bcrypt-hashed passwords and resilient MySQL/memory sessions.', styles))
    story.append(bullet('Dashboard showing vehicles, violations, paid and unpaid challans, revenue statistics, and AI summary.', styles))
    story.append(bullet('Vehicle registration, debounced search, detail history, update, and soft-delete archival.', styles))
    story.append(bullet('Traffic violation recording with optional AI photo plate OCR and AI category suggestion.', styles))
    story.append(bullet('Automatic challan generation within a MySQL transaction, with fines resolved solely on the server.', styles))
    story.append(bullet('Race-safe single and bulk challan payments with printable official receipts.', styles))
    story.append(bullet('Executive reports with Recharts, dynamic fines schedule, audit trail, and /ai-insights page (admin only).', styles))
    story.append(PageBreak())

    # ==================== CHAPTER 3: SYSTEM DESIGN ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 3: <br/>SYSTEM DESIGN', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('3.1 System Architecture', styles['SectionHeading']))
    story.append(Paragraph(
        'The system follows a three-tier architecture. The presentation tier is a React 18 SPA running in '
        'the browser. The application tier is a Node.js Express REST API enforcing authentication, CSRF '
        'protection, validation, AI provider orchestration, and business rules. The data tier is a MySQL 8.0 '
        'relational database storing records, sessions, fines, audit logs, and AI usage telemetry.',
        styles['Body'],
    ))
    arch_rows = [
        ['Presentation', 'React 18, Vite 5, Tailwind CSS 3, Framer Motion, Recharts', 'Renders pages, forms, tables, AI feedback badges, dark/light views, and charts'],
        ['Application', 'Node.js 20, Express 4, multer, sharp, @google/genai, express-validator', 'Enforces auth, CSRF, rate limits, EXIF stripping, server fines, and AI provider abstraction'],
        ['Data', 'MySQL 8.0 (InnoDB), mysql2 promise pool', 'Stores admins, vehicles, violations, challans, fines, audit_log, sessions, ai_usage, ai_events'],
    ]
    story.append(make_styled_table(['Layer', 'Technology', 'Responsibility'], arch_rows, [80, 175, 200], styles))
    story.append(Spacer(1, 8))
    story.append(Paragraph('Figure 1 below summarizes the end-to-end request flow.', styles['BodyLeft']))
    flow_diagram = """
  Traffic Officer / Admin
          |  (forms, photo capture, analytics views)
          v
  React SPA (browser)  --axios /api/*-->  Express Server
                                          |-- auth & CSRF middleware
                                          |-- validation + multer/sharp hardening
                                          |-- services & AI provider abstraction
                                          v
                                     MySQL 8.0 Database (9 Tables)
                                          |
                                          v
                          JSON response -> React -> Framer Motion UI
"""
    story.append(make_code_block(flow_diagram, styles))
    story.append(Paragraph('Figure 1: Three-tier request flow of the Traffic Management System', styles['Caption']))

    story.append(Paragraph('3.2 Modules in the System', styles['SectionHeading']))
    story.append(bullet('<b>Authentication Module</b>: verifies credentials with bcryptjs, enforces role tabs, manages sessions and CSRF.', styles))
    story.append(bullet('<b>Vehicle Module</b>: registers, searches, updates, archives, and restores vehicle records cleanly.', styles))
    story.append(bullet('<b>Violation &amp; Challan Module</b>: atomically records violations and creates challans with server fines.', styles))
    story.append(bullet('<b>AI Assistance Module</b>: exposes OCR plate reading, category suggestion, dashboard summary, and metrics.', styles))
    story.append(bullet('<b>Anomaly &amp; Audit Module</b>: detects statistical spikes/outliers/unpaid concentrations and logs audit events.', styles))
    story.append(bullet('<b>Fines &amp; Officer Administration Module</b>: manages statutory tariffs, officers (officer_rajesh, officer_priya, officer_amit), and demo resets.', styles))

    story.append(Paragraph('3.3 Use Case Analysis', styles['SectionHeading']))
    uc_rows = [
        ['Login and logout (role-checked)', 'Yes', 'Yes'],
        ['View dashboard and charts', 'Yes', 'Yes (summary limited)'],
        ['Register, search, edit, and archive vehicles', 'Yes', 'Yes (delete blocked with challans)'],
        ['Record violations & generate challans', 'Yes', 'Yes'],
        ['Scan plate photo / request AI violation suggestion', 'Yes', 'Yes (officer confirms every entry)'],
        ['Update payment status (single/bulk) and print receipts', 'Yes', 'Yes'],
        ['View reports, audit logs, AI metrics & anomaly insights', 'Yes', 'No (403 Forbidden)'],
        ['Manage officers, fines schedule & reset demo data', 'Yes', 'No (403 Forbidden)'],
    ]
    story.append(make_styled_table(['Use Case', 'Administrator', 'Traffic Officer'], uc_rows, [235, 95, 125], styles))
    story.append(Paragraph('Table 1: Use case summary by actor', styles['Caption']))

    story.append(Paragraph('3.4 Data Flow and Database Design (MySQL 8.0)', styles['SectionHeading']))
    story.append(Paragraph(
        'All persistent data resides in MySQL 8.0 (InnoDB, utf8mb4_unicode_ci) accessed exclusively through '
        'raw parameterised mysql2 SQL queries and versioned SQL migrations (001 through 007). Table 2 '
        'lists the relational tables and Table 3 specifies the seeded staff and statutory fines schedule.',
        styles['Body'],
    ))
    db_rows = [
        ['admins', 'id, username (UQ), password_hash, name, role, badge_no, zone', 'Administrator and field officer accounts'],
        ['vehicles', 'id, plate_no (UQ), owner_name, owner_cnic, owner_phone, vehicle_type, archived_at', 'Registered vehicles and soft-delete archive state'],
        ['violations', 'id, vehicle_id (FK), violation_type, location, officer_id (FK), fine_amount', 'Recorded traffic offences'],
        ['challans', 'id, challan_no (UQ), violation_id (FK, UQ), vehicle_id (FK), total_amount, status, paid_at', 'Fine notices and settlement status'],
        ['fines', 'id, violation_type (UQ), amount, is_active, updated_at, updated_by', 'Authoritative server-side statutory tariff schedule'],
        ['audit_log', 'id, actor_id, actor_name, action, entity, entity_id, details (JSON), ip', 'Tamper-evident record of mutations and AI events'],
        ['sessions', 'session_id, expires, data', 'Login sessions (express-mysql-session)'],
        ['ai_usage', 'user_id, month (YYYY-MM), request_count, updated_at', 'Atomic per-user monthly AI request cap counters'],
        ['ai_events', 'id, type, user_id, outcome (accepted/rejected/edited), confidence, suggested_type', 'Privacy-preserving AI accuracy feedback outcomes'],
    ]
    story.append(make_styled_table(['Table', 'Key Columns', 'Purpose'], db_rows, [75, 225, 155], styles))
    story.append(Paragraph('Table 2: Complete MySQL 8.0 database schema (9 tables)', styles['Caption']))

    seed_rows = [
        ['Accounts (seed.js)', 'admin (Chief Controller Sharma, ADM-001), officer_rajesh (Rajesh Kumar, OFF-101), officer_priya (Priya Singh, OFF-102), officer_amit (Amit Verma, OFF-103)', 'Matches Login demo controls and Reports charts'],
        ['Fines Schedule (fines.js / fines)', 'Over Speeding: Rs. 1,500 | Signal Jump: Rs. 1,000 | No Seatbelt: Rs. 800 | No Helmet: Rs. 500 | Wrong Parking: Rs. 300 | Drunk Driving: Rs. 5,000', 'Server resolves amount solely from active fines table'],
    ]
    story.append(make_styled_table(['Category', 'Configured Values in Seed & Codebase', 'Enforcement Rule'], seed_rows, [110, 225, 120], styles))
    story.append(Paragraph('Table 3: Seeded staff directory and authoritative statutory fines schedule', styles['Caption']))
    story.append(PageBreak())

    # ==================== CHAPTER 4: IMPLEMENTATION ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 4: <br/>IMPLEMENTATION', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('4.1 Core Implementation Excerpts', styles['SectionHeading']))
    story.append(Paragraph('4.1.1 Login Authentication (Express route)', styles['SubHeading']))
    story.append(make_code_block("""
router.post('/login', loginLimiter, verifyCsrf, validate, async (req, res) => {
  const { username, password, role } = req.body;
  const [rows] = await db.pool.query(
    'SELECT id, username, password_hash, name, role FROM admins WHERE username=?',
    [username.trim().toLowerCase()]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  if (user.role !== role)
    return res.status(403).json({ error: 'ROLE_MISMATCH' });
  req.session.regenerate((err) => { /* bind session and preserve CSRF */ });
});""", styles))
    story.append(Paragraph('Figure 2: Login route with parameterised SQL query, bcrypt check, and session regeneration', styles['Caption']))

    story.append(Paragraph('4.1.2 Atomic Violation Recording and Challan Generation', styles['SubHeading']))
    story.append(make_code_block("""
// Violation & Challan commit in one MySQL transaction; fine is server-owned
await withTransaction(async (conn) => {
  const serverFine = getFineForViolation(violation_type);
  if (serverFine === null) throw httpError(400, 'Unknown violation type');
  const [ins] = await conn.query(
    `INSERT INTO violations (vehicle_id, violation_type, location,
     officer_id, officer_name, fine_amount) VALUES (?, ?, ?, ?, ?, ?)`,
    [vehicle.id, violation_type, location, officer.id, officer.name, serverFine]
  );
  const challanNo = generateChallanNo(ins.insertId);
  await conn.query(
    `INSERT INTO challans (challan_no, violation_id, vehicle_id,
     total_amount, status) VALUES (?, ?, ?, ?, "unpaid")`,
    [challanNo, ins.insertId, vehicle.id, serverFine]
  );
});""", styles))
    story.append(Paragraph('Figure 3: Transactional service creating a violation and its challan atomically', styles['Caption']))

    story.append(Paragraph('4.1.3 Race-Safe Payment and Dashboard Aggregates', styles['SubHeading']))
    story.append(make_code_block("""
// Conditional atomic update prevents concurrent double-settlement (409)
const [res] = await pool.query(
  "UPDATE challans SET status='paid', paid_at=NOW() WHERE id=? AND status='unpaid'",
  [challanId]
);
if (res.affectedRows === 0) {
  return res.status(409).json({ error: 'CONFLICT', message: 'Already paid.' });
}
""", styles))
    story.append(Paragraph('Figure 4: Conditional SQL UPDATE protecting challan payment idempotency', styles['Caption']))

    story.append(Paragraph('4.2 Screens of the Application', styles['SectionHeading']))
    scr_rows = [
        ['Login (/login)', 'Admin and Officer role tabs, animated indicator, validation, and dev quick-fill buttons.'],
        ['Dashboard (/dashboard)', 'Four animated KPI cards, weekly trends, AI executive summary (admin), and recent violations.'],
        ['Vehicles (/vehicles, /vehicles/:id)', 'Plate-normalised registration, debounced search, archive/restore with confirmation, and history.'],
        ['Violations (/violations)', 'Record form with Scan plate from photo, Suggest with AI, live server fine preview, and paginated list.'],
        ['Challans & Receipt (/challans, /challans/:id)', 'Paid/Unpaid filters, single & bulk Pay actions, and print-ready receipt layout.'],
        ['Reports, Officers, Fines, Audit (admin)', 'Recharts analytics with CSV export, officer management, dynamic tariffs, and audit trail.'],
        ['AI Insights (/ai-insights, admin)', 'AI Accuracy feedback cards, 7/30/90-day period filter, and statistical anomaly signal cards.'],
    ]
    story.append(make_styled_table(['Screen', 'Description'], scr_rows, [145, 310], styles))
    story.append(Paragraph('Table 4: Implemented frontend screens and capabilities', styles['Caption']))
    story.append(PageBreak())

    # ==================== CHAPTER 6 (AFTER CH4, BEFORE CH5): AI-ASSISTED FEATURES ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 6: <br/>AI-ASSISTED FEATURES', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('6.1 Overview', styles['SectionHeading']))
    story.append(Paragraph(
        'To reduce field entry friction and strengthen administrative oversight without sacrificing legal '
        'accountability, TMS integrates three AI-assisted features along with an optional executive '
        'dashboard summary:',
        styles['Body'],
    ))
    story.append(bullet('<b>Plate Reader from Photo (Feature A)</b>: Enables officers on the Violations page to capture or upload a vehicle photograph. The vision model extracts candidate license plate text, normalises it against Indian plate rules (XX-00-XX-0000), and pre-fills the plate field with an "AI read, please verify" confidence badge.', styles))
    story.append(bullet('<b>Violation Suggestion from Description (Feature B)</b>: Accepts an officer\'s brief 3–300 character description of an incident and suggests the closest matching category from the server\'s active fines list, paired with its authoritative fine amount.', styles))
    story.append(bullet('<b>Anomaly Detection for Administrators (Feature C)</b>: Computes purely deterministic statistical signals across configurable 7-, 30-, and 90-day windows to surface vehicle violation spikes, officer daily volume outliers, and high-unpaid zones on the /ai-insights page.', styles))
    story.append(bullet('<b>Dashboard Executive Summary (Optional Feature D)</b>: Summarizes strictly aggregate counters, collected revenue totals, and top zones into a concise three-sentence overview cached for 1 hour.', styles))

    story.append(Paragraph('6.2 Human-in-the-Loop Principle', styles['SectionHeading']))
    story.append(Paragraph(
        'A core engineering rule of TMS is that no AI output may create a violation, challan, fine, or audit '
        'mutation autonomously. Every AI feature operates exclusively as an advisory pre-fill or supervisory '
        'signal. Scanned plates below a 70% confidence threshold or outside valid Indian plate patterns return '
        'null so the officer must enter the plate manually rather than accepting a silent guess. Likewise, AI '
        'violation suggestions present "Use this" and "Ignore" controls beside the explicit disclaimer: '
        '"AI suggestions can be wrong. Confirm the violation before saving." Fine amounts are always looked '
        'up on the server from the MySQL fines table—any fine value emitted by a language model or manipulated '
        'client payload is ignored.',
        styles['Body'],
    ))

    story.append(Paragraph('6.3 Architecture', styles['SectionHeading']))
    story.append(Paragraph(
        'The AI subsystem is decoupled behind server/src/ai/provider.js, exposing readPlateFromImage, '
        'suggestViolation, and summarizeDashboard. In production/development with AI_PROVIDER=gemini, it invokes '
        'Google\'s official @google/genai SDK (v3.6.1) with strict JSON schema prompting and a 15-second '
        'per-request timeout. When NODE_ENV=test or AI_PROVIDER=mock, MockProvider supplies deterministic fixtures '
        'so automated test suites never perform external network calls. All HTTP endpoints live under /api/ai '
        'and share existing requireLogin, requireRole, and verifyCsrf guards.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'Cost and abuse protections operate on two layers: (1) express-rate-limit enforces per-user hourly limits '
        '(20 plate scans/hour, 60 suggestions/hour, keyed by authenticated user ID rather than IP), and '
        '(2) checkAndIncrementMonthlyUsage enforces AI_MONTHLY_LIMIT using a single atomic MySQL query against '
        'ai_usage (ON DUPLICATE KEY UPDATE request_count = IF(request_count &lt; ?, request_count + 1, request_count)). '
        'Upstream errors are typed and sanitized: timeouts map to 504 AI_TIMEOUT, upstream quotas map to '
        '429 AI_PROVIDER_QUOTA, invalid keys map to 503 AI_DISABLED, 5xx errors map to 502 AI_PROVIDER_ERROR, '
        'and malformed JSON maps to 422 AI_BAD_RESPONSE.',
        styles['Body'],
    ))
    story.append(make_code_block("""
// Atomic monthly cap enforcement in aiService.js (prevents race overages)
const [result] = await pool.query(
  `INSERT INTO ai_usage (user_id, month, request_count) VALUES (?, ?, 1)
   ON DUPLICATE KEY UPDATE
     request_count = IF(request_count < ?, request_count + 1, request_count)`,
  [userId, month, monthlyLimit]
);
if (result.affectedRows === 0) {
  throw new AiError('AI_MONTHLY_LIMIT', 'Monthly AI limit reached.', 429);
}
""", styles))
    story.append(Paragraph('Figure 5: Atomic single-query AI monthly cap enforcement and typed error handling', styles['Caption']))

    story.append(Paragraph('6.4 Privacy and Security', styles['SectionHeading']))
    story.append(bullet('<b>Zero Personal Data Transmission</b>: Owner names, mobile numbers, CNIC identifiers, and license plates in dashboard summaries are never transmitted to any AI provider. Plate OCR sends only pixel data; violation suggestion sends only the brief incident text and valid category names; summary sends only aggregate counts.', styles))
    story.append(bullet('<b>Upload &amp; Image Hardening</b>: Multipart uploads use multer.memoryStorage (max 5 MB, never written to disk or DB). The server inspects actual file magic bytes (JPEG, PNG, WebP) to reject renamed executables or text files, and uses sharp with limitInputPixels=40,000,000 (40 MP) and .rotate() to strip EXIF GPS/device metadata.', styles))
    story.append(bullet('<b>Secret Isolation &amp; Redaction</b>: AI_API_KEY is read strictly from server/.env, never returned to the browser in /api/ai/status or error responses, and scrubbed from all Winston log output.', styles))
    story.append(bullet('<b>Feedback Privacy</b>: The ai_events table logs only feature type, outcome (accepted, rejected, edited), numeric confidence, and selected category—never officer free-text descriptions or raw model responses.', styles))

    story.append(Paragraph('6.5 Anomaly Detection Rules', styles['SectionHeading']))
    story.append(Paragraph(
        'Implemented in pure, unit-tested statistical functions (server/src/ai/anomaly.js) with zero external AI calls '
        'and 5-minute per-period memory caching, GET /api/ai/insights computes signals using three quantitative rules. '
        'Every generated flag explicitly states: "Review recommended. This is a statistical signal, not a finding of wrongdoing."',
        styles['Body'],
    ))
    anom_rows = [
        ['1a. Vehicle 24h Spike', 'Any vehicle accumulating >= 3 violations within 24 hours', 'Flag high (>=5) or medium (3-4) severity with plate link'],
        ['1b. Vehicle 7d Outlier', 'Vehicle 7-day violation count > fleet mean + 3 * std dev (min 10 vehicles)', 'Skipped with explicit note when fleet size < 10'],
        ['2. Officer Daily Outlier', 'Officer daily challan count > officer 30d mean + 3 * std dev (min 14 active days)', 'Reports "insufficient data" if officer has < 14 active days'],
        ['3. Unpaid Zone Concentration', 'Zone/location unpaid challans > 50% of total when total >= 10 challans', 'Flagged for administrative payment follow-up review'],
    ]
    story.append(make_styled_table(['Rule', 'Statistical Criterion', 'Handling & Guardrail'], anom_rows, [115, 200, 140], styles))
    story.append(Paragraph('Table 5: Pure statistical anomaly detection rules and sample-size guardrails', styles['Caption']))

    story.append(Paragraph('6.6 Accuracy Evaluation', styles['SectionHeading']))
    story.append(Paragraph(
        'TMS includes both a live verification harness (server/scripts/ai-smoke.js using synthetic PNG fixtures and '
        'descriptions.json) and an officer feedback metrics endpoint (GET /api/ai/metrics). Because no live '
        'Gemini API key was supplied during offline evaluation, live external model calls remain marked as "Live '
        'evaluation pending", while all automated mock, statistical, security, concurrency, and Playwright end-to-end '
        'checks executed cleanly.',
        styles['Body'],
    ))
    eval_rows = [
        ['plate:clear (synthetic PNG)', 'KA-01-AB-1234', 'Live evaluation pending', 'Pending (Mock: PASS, conf 0.94)'],
        ['plate:blurred (blur sigma=6)', 'MH-02-CD-5678 or null', 'Live evaluation pending', 'Pending (Mock low-conf rejects <0.7)'],
        ['plate:no_plate (blank shape)', 'null', 'Live evaluation pending', 'Pending (Mock invalid returns null)'],
        ['suggest (10 fixture cases)', 'Matched active fines / null', 'Live evaluation pending', 'Pending (Mock: 10/10 deterministic)'],
        ['Monthly cap concurrency (20x)', '10 allowed, 10 HTTP 429', '10 allowed, 10 AI_MONTHLY_LIMIT', 'PASS (100% Atomic)'],
        ['Seeded anomaly suite', '>= 3 flags across 3 rules', '3 flags generated cleanly', 'PASS (21/21 Jest suites pass)'],
    ]
    story.append(make_styled_table(['Case / Benchmark', 'Expected Output', 'Actual Live Output', 'Status / Note'], eval_rows, [120, 115, 115, 105], styles))
    story.append(Paragraph('Table 6: AI smoke test (ai-smoke.js) and deterministic verification summary', styles['Caption']))

    story.append(Paragraph('6.7 Limitations and Ethics', styles['SectionHeading']))
    story.append(bullet('<b>Variable OCR Accuracy</b>: Plate recognition quality degrades under poor night lighting, motion blur, occluded digits, or angled captures; automated scans must never be treated as legal evidence.', styles))
    story.append(bullet('<b>False Positives in Anomaly Signals</b>: High daily challan counts or elevated 7-day fleet metrics can reflect scheduled enforcement drives rather than irregularities. Administrators must investigate context before acting.', styles))
    story.append(bullet('<b>Mandatory Officer Verification</b>: Officers remain solely responsible for inspecting physical plates, confirming infraction categories, and adhering to statutory rules before issuing citations.', styles))
    story.append(bullet('<b>Zero Model Training on Operational Data</b>: Field images, incident notes, and enforcement logs processed by TMS are never shared with third parties for model training.', styles))
    story.append(PageBreak())

    # ==================== CHAPTER 5: CONCLUSION ====================
    story.append(Spacer(1, 180))
    story.append(Paragraph('CHAPTER 5: <br/>CONCLUSION', styles['ChapterHeading']))
    story.append(PageBreak())

    story.append(Paragraph('5.1 Conclusion', styles['SectionHeading']))
    story.append(Paragraph(
        'The Traffic Management System was designed and developed to streamline traffic-related administration '
        'through a resilient, auditable web platform. It automates vehicle registration, violation recording, '
        'challan generation, payment settlement, dynamic fine scheduling, and reporting while significantly '
        'reducing manual paperwork and clerical discrepancies.',
        styles['Body'],
    ))
    story.append(Paragraph(
        'Using Node.js 20, Express 4, MySQL 8.0, and React 18 styled with Tailwind CSS, the application enforces '
        'parameterised SQL queries, bcrypt password hashing, CSRF tokens, conditional payment locks, and '
        'transactional challan issuance. The addition of AI-assisted plate OCR, category suggestion, and '
        'pure statistical anomaly detection enhances productivity under strict human-in-the-loop guarantees '
        'and zero PII leakage, backed by automated Jest, Vitest + axe-core, and Playwright end-to-end tests.',
        styles['Body'],
    ))

    story.append(Paragraph('5.2 Future Scope', styles['SectionHeading']))
    story.append(bullet('Integration with an online payment gateway for digital citizen challan payments.', styles))
    story.append(bullet('SMS and email notifications for challan issuance and overdue payment reminders.', styles))
    story.append(bullet('GPS-based patrol location tracking and junction heatmaps.', styles))
    story.append(bullet('A React Native mobile application for field officers on Android and iOS devices.', styles))
    story.append(bullet('Cloud deployment with managed MySQL and a global CDN for static frontend assets.', styles))
    story.append(bullet('Fine-grained regional role permissions across multiple municipal districts.', styles))
    story.append(bullet('Improved accuracy through feedback-based tuning with consent.', styles))
    story.append(bullet('Integration with government transport databases for real-time Vahan/Parivahan verification.', styles))
    story.append(PageBreak())

    # ==================== REFERENCES ====================
    story.append(Paragraph('REFERENCES', styles['RefHeading']))
    refs = [
        '[1] A. Banks and E. Porcello, <i>Learning React: Modern Patterns for Developing React Apps</i>, 2nd ed., O\'Reilly Media, 2020.',
        '[2] Node.js Foundation. <i>Node.js 20 LTS Documentation</i>. https://nodejs.org/en/docs',
        '[3] Express.js. <i>Express - Node.js Web Application Framework</i>. https://expressjs.com/',
        '[4] Oracle Corporation. <i>MySQL 8.0 Reference Manual</i>. https://dev.mysql.com/doc/refman/8.0/en/',
        '[5] Google AI for Developers. <i>Google GenAI Node.js SDK (@google/genai)</i>. https://ai.google.dev/',
        '[6] React Team &amp; Vite Team. <i>React 18 and Vite 5 Guides</i>. https://react.dev/ and https://vitejs.dev/',
        '[7] Tailwind Labs &amp; Framer. <i>Tailwind CSS and Framer Motion Documentation</i>. https://tailwindcss.com/docs',
        '[8] Recharts Team &amp; Deque Systems. <i>Recharts API &amp; axe-core Accessibility Rules</i>. https://recharts.org/',
        '[9] Jest, Vitest &amp; Microsoft Playwright. <i>Full-Stack Automated Testing Suites</i>. https://playwright.dev/',
        '[10] Sharp &amp; Multer Maintainers. <i>High-Performance Image Metadata Sanitization in Node.js</i>.',
        '[11] Ministry of Road Transport and Highways (MoRTH). <i>Central Motor Vehicles Rules &amp; E-Challan Guidelines</i>.',
    ]
    for r in refs:
        story.append(Paragraph(r, styles['BodyLeft']))

    doc.multiBuild(story)


if __name__ == '__main__':
    primary = r'C:\Users\dewan\Downloads\Miniproject\docs\MiniProject_TMS_NodeJS_React_MySQL.pdf'
    target_downloads = r'C:\Users\dewan\Downloads\pdf and PPt\MiniProject_TMS_NodeJS_React_MySQL.pdf'
    build_report(primary)
    shutil.copy2(primary, target_downloads)
    print(f'Generated report successfully:\n  1. {primary}\n  2. {target_downloads}')
