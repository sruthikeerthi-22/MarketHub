import json
import os
from datetime import datetime, timedelta, timezone
from .extensions import db
from .models import User, Seller, Category, Product, Address, Cart, Order, OrderItem, Payment, Review
from .auth import hash_password


def _days_ago(days: int) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=days)


def seed_if_empty():
    if User.query.count() > 0:
        return
    seed_database(reset=False)


def seed_database(reset: bool = False):
    if reset:
        db.drop_all()
        db.create_all()

    admin_pw = os.environ.get("DEMO_ADMIN_PASSWORD") or "Admin@MarketHub2026"
    seller_pw = os.environ.get("DEMO_SELLER_PASSWORD") or "Seller@MarketHub2026"
    customer_pw = os.environ.get("DEMO_CUSTOMER_PASSWORD") or "Customer@MarketHub2026"

    # 1. Users: 1 Admin, 5 Sellers (4 approved, 1 pending), 3 Customers
    admin = User(
        name="Claire Vance",
        email="admin@markethub.com",
        password_hash=hash_password(admin_pw),
        role="admin",
        phone="+1 (415) 555-0100",
        is_active=True,
    )

    seller_users = [
        User(name="Henrik Lindqvist", email="seller1@markethub.com", password_hash=hash_password(seller_pw), role="seller", phone="+1 (206) 555-0141", is_active=True),
        User(name="Sofia Moretti", email="seller2@markethub.com", password_hash=hash_password(seller_pw), role="seller", phone="+1 (312) 555-0188", is_active=True),
        User(name="Arthur Pendelton", email="seller3@markethub.com", password_hash=hash_password(seller_pw), role="seller", phone="+1 (617) 555-0124", is_active=True),
        User(name="Maya Takahashi", email="seller4@markethub.com", password_hash=hash_password(seller_pw), role="seller", phone="+1 (503) 555-0169", is_active=True),
        User(name="Lucas Lind", email="pending.seller@markethub.com", password_hash=hash_password(seller_pw), role="seller", phone="+1 (512) 555-0195", is_active=True),
    ]

    customers = [
        User(name="Alice Mercer", email="alice@example.com", password_hash=hash_password(customer_pw), role="customer", phone="+1 (415) 555-0132", is_active=True),
        User(name="Marcus Chen", email="marcus@example.com", password_hash=hash_password(customer_pw), role="customer", phone="+1 (646) 555-0174", is_active=True),
        User(name="Elena Rostova", email="elena@example.com", password_hash=hash_password(customer_pw), role="customer", phone="+1 (305) 555-0155", is_active=True),
    ]

    db.session.add(admin)
    db.session.add_all(seller_users)
    db.session.add_all(customers)
    db.session.flush()

    for u in [admin, *seller_users, *customers]:
        db.session.add(Cart(user_id=u.id))

    # 2. Sellers
    sellers = [
        Seller(
            user_id=seller_users[0].id,
            store_name="Nordic Acoustic Lab",
            slug="nordic-acoustic-lab",
            description="Precision wireless headphones, studio monitors, and tactile desktop electronics engineered in Seattle.",
            business_email="studio@nordicacoustic.example",
            location="Seattle, WA",
            status="approved",
        ),
        Seller(
            user_id=seller_users[1].id,
            store_name="Vespera Home Atelier",
            slug="vespera-home-atelier",
            description="Architectural espresso machines, sculptural task lighting, and ceramic kitchen essentials.",
            business_email="atelier@vesperahome.example",
            location="Chicago, IL",
            status="approved",
        ),
        Seller(
            user_id=seller_users[2].id,
            store_name="Kestrel Leather & Goods",
            slug="kestrel-leather-goods",
            description="Full-grain vegetable-tanned travel luggage, mechanical timepieces, and heirloom carry goods.",
            business_email="craft@kestrelgoods.example",
            location="Boston, MA",
            status="approved",
        ),
        Seller(
            user_id=seller_users[3].id,
            store_name="Summit Trail Outfitters",
            slug="summit-trail-outfitters",
            description="Field-tested alpine gear, insulated hydration vessels, and thoughtfully bound outdoor monographs.",
            business_email="hello@summittrail.example",
            location="Portland, OR",
            status="approved",
        ),
        Seller(
            user_id=seller_users[4].id,
            store_name="Solstice Ceramics Studio",
            slug="solstice-ceramics-studio",
            description="Small-batch stoneware tableware and hand-thrown architectural planters awaiting marketplace review.",
            business_email="kiln@solsticeceramics.example",
            location="Austin, TX",
            status="pending",
        ),
    ]
    db.session.add_all(sellers)
    db.session.flush()

    # 3. Categories (6 categories)
    categories = [
        Category(name="Electronics & Audio", slug="electronics-audio", description="Reference headphones, studio DACs, mechanical keyboards, and wireless chargers."),
        Category(name="Home & Kitchen", slug="home-kitchen", description="Espresso machines, pour-over kettles, stoneware, and culinary tools."),
        Category(name="Fashion & Travel", slug="fashion-travel", description="Full-grain leather weekenders, modular backpacks, and merino travel layers."),
        Category(name="Watches & Instruments", slug="watches-instruments", description="Mechanical chronographs, field watches, and precision desk instruments."),
        Category(name="Workspace & Lighting", slug="workspace-lighting", description="Articulated task lamps, solid walnut risers, and acoustic desk mats."),
        Category(name="Outdoor & Craft", slug="outdoor-craft", description="Insulated flasks, titanium camp cookware, field notebooks, and design books."),
    ]
    db.session.add_all(categories)
    db.session.flush()

    cat_map = {c.slug: c.id for c in categories}

    # 4. 24 Realistic Products across 6 categories & 4 approved sellers
    products_data = [
        # --- Electronics & Audio (4) ---
        {
            "seller": sellers[0], "category": "electronics-audio",
            "title": "Nordic Studio ANC Wireless Headphones",
            "slug": "nordic-studio-anc-headphones",
            "description": "Closed-back planar magnetic wireless headphones tuned for neutral studio reference. Features brushed aluminum yokes, memory-foam lambskin earpads, 45-hour battery life, and adaptive hybrid active noise cancellation.",
            "price": 329.00, "compare_at_price": 379.00, "stock": 18, "sku": "NAL-ANC-01",
            "image_url": "/src/assets/images/product_audio_headphones_1796041535101.jpg",
            "featured": True,
            "specs": {"Driver": "40mm Planar Magnetic", "Battery": "45 Hours USB-C", "Connectivity": "Bluetooth 5.3 / 3.5mm"},
        },
        {
            "seller": sellers[0], "category": "electronics-audio",
            "title": "Klang Compact Reference Bookshelf Speakers",
            "slug": "klang-compact-bookshelf-speakers",
            "description": "Bi-amplified nearfield monitors housed in damped Baltic birch cabinets with matte navy acoustic baffles. Built-in 24-bit/192kHz USB-C DAC and optical input.",
            "price": 449.00, "compare_at_price": None, "stock": 9, "sku": "NAL-SPK-02",
            "image_url": "/images/products/bookshelf_speakers.svg",
            "featured": False,
            "specs": {"Output": "90W Class-D Bi-Amp", "Frequency": "48Hz - 22kHz", "Inputs": "USB-C, Optical, RCA"},
        },
        {
            "seller": sellers[0], "category": "electronics-audio",
            "title": "Tactile 75% Aluminum Mechanical Keyboard",
            "slug": "tactile-75-aluminum-keyboard",
            "description": "CNC-milled anodized navy aluminum chassis with gasket-mounted brass plate, hot-swappable tactile switches, and double-shot PBT keycaps with subtle burnt-orange accent esc.",
            "price": 195.00, "compare_at_price": 225.00, "stock": 24, "sku": "NAL-KEY-03",
            "image_url": "/images/products/mechanical_keyboard.svg",
            "featured": False,
            "specs": {"Layout": "75% Compact (84 Keys)", "Connectivity": "Tri-Mode Wireless / USB-C", "Chassis": "6063 CNC Aluminum"},
        },
        {
            "seller": sellers[0], "category": "electronics-audio",
            "title": "Monolith 3-in-1 Qi2 MagSafe Valet Dock",
            "slug": "monolith-qi2-valet-dock",
            "description": "Weighted solid slate and anodized steel charging stand delivering 15W fast Qi2 wireless power to phone, watch, and earbuds simultaneously with concealed braided cabling.",
            "price": 118.00, "compare_at_price": None, "stock": 4, "sku": "NAL-CHG-04",
            "image_url": "/images/products/wireless_dock.svg",
            "featured": False,
            "specs": {"Output": "15W Qi2 + 5W Watch + 5W Buds", "Material": "Machined Steel & Slate", "Cable": "2m Braided USB-C"},
        },

        # --- Home & Kitchen (4) ---
        {
            "seller": sellers[1], "category": "home-kitchen",
            "title": "Vespera Dual-Boiler Home Espresso Machine",
            "slug": "vespera-dual-boiler-espresso-machine",
            "description": "PID-regulated stainless steel espresso brewer with matte navy side panels and hand-turned American walnut portafilter handles. Pulls café-grade espresso while steaming microfoam concurrently.",
            "price": 1190.00, "compare_at_price": 1350.00, "stock": 6, "sku": "VHA-ESP-01",
            "image_url": "/src/assets/images/product_home_espresso_1796041534720.jpg",
            "featured": True,
            "specs": {"Boiler": "Dual Stainless PID", "Pressure": "9-Bar Rotary Pump", "Portafilter": "58mm Commercial Walnut"},
        },
        {
            "seller": sellers[1], "category": "home-kitchen",
            "title": "Stagg Matte Navy Gooseneck Electric Kettle",
            "slug": "stagg-navy-gooseneck-kettle",
            "description": "Precision variable-temperature pour-over kettle with counterbalanced walnut handle, 1200W quick-heat base, and built-in brew stopwatch.",
            "price": 165.00, "compare_at_price": 185.00, "stock": 22, "sku": "VHA-KET-02",
            "image_url": "/images/products/gooseneck_kettle.svg",
            "featured": False,
            "specs": {"Capacity": "0.9 Liters", "Temp Range": "104°F - 212°F", "Material": "304 Stainless & Walnut"},
        },
        {
            "seller": sellers[1], "category": "home-kitchen",
            "title": "Atelier Stoneware Pour-Over Carafe Set",
            "slug": "atelier-stoneware-carafe-set",
            "description": "Wheel-thrown matte cream ceramic dripper paired with a ribbed borosilicate glass server and two tasting tumblers. Engineered for even thermal retention.",
            "price": 78.00, "compare_at_price": None, "stock": 31, "sku": "VHA-CRF-03",
            "image_url": "/images/products/ceramic_carafe.svg",
            "featured": False,
            "specs": {"Capacity": "600ml Server", "Filter Size": "02 Cone Paper", "Care": "Dishwasher Safe"},
        },
        {
            "seller": sellers[1], "category": "home-kitchen",
            "title": "Forged Carbon Steel Chef Knife 8-Inch",
            "slug": "forged-carbon-steel-chef-knife",
            "description": "Full-tang Japanese high-carbon steel blade heat-treated to 61 HRC, balanced with a stabilized smoked oak octagonal handle and leather saya sheath.",
            "price": 148.00, "compare_at_price": None, "stock": 14, "sku": "VHA-KNF-04",
            "image_url": "/images/products/chef_knife.svg",
            "featured": False,
            "specs": {"Blade": "205mm High-Carbon Steel", "Hardness": "61 HRC", "Handle": "Smoked Oak"},
        },

        # --- Fashion & Travel (4) ---
        {
            "seller": sellers[2], "category": "fashion-travel",
            "title": "Kestrel Full-Grain Cognac Leather Weekender",
            "slug": "kestrel-cognac-leather-weekender",
            "description": "Hand-stitched full-grain vegetable-tanned Tuscan leather duffle sized for overhead cabin bins. Solid brushed brass buckles, padded 16-inch laptop sleeve, and cotton twill lining.",
            "price": 485.00, "compare_at_price": 540.00, "stock": 11, "sku": "KLG-BAG-01",
            "image_url": "/src/assets/images/product_leather_weekender_1796041535449.jpg",
            "featured": True,
            "specs": {"Volume": "42 Liters (Carry-On)", "Leather": "Full-Grain Vegetable-Tanned", "Hardware": "Solid Brushed Brass"},
        },
        {
            "seller": sellers[2], "category": "fashion-travel",
            "title": "Voyager Waxed Canvas Commuter Backpack",
            "slug": "voyager-waxed-canvas-backpack",
            "description": "Weatherproof 18oz Scottish waxed canvas pack with bridle leather straps, quick-access magnetic Fidlock closures, and suspended tech compartment.",
            "price": 235.00, "compare_at_price": None, "stock": 19, "sku": "KLG-BPK-02",
            "image_url": "/images/products/canvas_backpack.svg",
            "featured": False,
            "specs": {"Volume": "22 Liters", "Fabric": "18oz Halley Stevensons Waxed Canvas", "Laptop Fit": "Up to 16\""},
        },
        {
            "seller": sellers[2], "category": "fashion-travel",
            "title": "Merino Waffle-Knit Fisherman Crewneck",
            "slug": "merino-waffle-fisherman-crewneck",
            "description": "Midweight 100% extrafine Australian merino wool sweater knitted in a dense architectural waffle stitch. Naturally breathable, odor-resistant, and shaped for year-round layering.",
            "price": 158.00, "compare_at_price": 180.00, "stock": 27, "sku": "KLG-SWT-03",
            "image_url": "/images/products/merino_sweater.svg",
            "featured": False,
            "specs": {"Material": "100% Extrafine Merino Wool", "Gauge": "7-Gauge Waffle Knit", "Color": "Deep Maritime Navy"},
        },
        {
            "seller": sellers[2], "category": "fashion-travel",
            "title": "Heritage Saddle-Stitched Cardfolio",
            "slug": "heritage-saddle-stitched-cardfolio",
            "description": "Slim 6-slot bifold wallet hand-sewn with waxed linen thread and burnished edges. Ages into a rich patina over years of daily carry.",
            "price": 84.00, "compare_at_price": None, "stock": 35, "sku": "KLG-WLT-04",
            "image_url": "/images/products/leather_wallet.svg",
            "featured": False,
            "specs": {"Capacity": "6-8 Cards + Folded Bills", "Thickness": "7mm Slim Profile", "Protection": "RFID Shielded Core"},
        },

        # --- Watches & Instruments (4) ---
        {
            "seller": sellers[2], "category": "watches-instruments",
            "title": "Meridian Automatic Navy Chronograph Watch",
            "slug": "meridian-automatic-navy-chronograph",
            "description": "39mm brushed 316L stainless steel mechanical chronograph featuring a sunray deep navy dial, signal-orange sweep hand, domed sapphire crystal, and stitched Italian calfskin strap.",
            "price": 780.00, "compare_at_price": 890.00, "stock": 7, "sku": "KLG-WCH-01",
            "image_url": "/src/assets/images/product_watch_chronograph_1796041536039.jpg",
            "featured": True,
            "specs": {"Case": "39mm 316L Stainless Steel", "Movement": "Automatic Column-Wheel", "Water Resistance": "100m / 10 ATM"},
        },
        {
            "seller": sellers[2], "category": "watches-instruments",
            "title": "Helios Titanium Solar Field Watch",
            "slug": "helios-titanium-solar-field-watch",
            "description": "Featherweight Grade 5 titanium field watch powered by a 6-month solar reserve movement with Super-LumiNova indices and woven nylon NATO strap.",
            "price": 340.00, "compare_at_price": None, "stock": 15, "sku": "KLG-WCH-02",
            "image_url": "/images/products/field_watch.svg",
            "featured": False,
            "specs": {"Case": "38mm Grade 5 Titanium", "Crystal": "Anti-Reflective Sapphire", "Weight": "44g Head Only"},
        },
        {
            "seller": sellers[0], "category": "watches-instruments",
            "title": "Chrono Machined Brass Fountain Pen",
            "slug": "chrono-machined-brass-fountain-pen",
            "description": "Precision-turned solid brass fountain pen fitted with a German Schmidt fine iridium nib and magnetic snap cap for balanced daily journaling.",
            "price": 96.00, "compare_at_price": None, "stock": 29, "sku": "NAL-PEN-03",
            "image_url": "/images/products/brass_pen.svg",
            "featured": False,
            "specs": {"Nib": "Schmidt Fine Stainless", "Body": "Solid C36000 Brass", "Ink": "Standard International Converter"},
        },
        {
            "seller": sellers[1], "category": "watches-instruments",
            "title": "Boreal Analog Desk Hygrometer & Clock",
            "slug": "boreal-analog-desk-weather-instrument",
            "description": "Milled anodized aluminum desktop clock and precision hair-hygrometer/barometer dial inspired by maritime navigation instruments.",
            "price": 175.00, "compare_at_price": 210.00, "stock": 10, "sku": "VHA-INS-04",
            "image_url": "/images/products/desk_clock.svg",
            "featured": False,
            "specs": {"Functions": "Quartz Clock + Hygrometer", "Diameter": "110mm Weighted Base", "Finish": "Bead-Blasted Navy"},
        },

        # --- Workspace & Lighting (4) ---
        {
            "seller": sellers[1], "category": "workspace-lighting",
            "title": "Atelier Articulated Task Desk Lamp",
            "slug": "atelier-articulated-task-desk-lamp",
            "description": "Precision spring-balanced studio task lamp in anodized slate aluminum and burnt-orange shade with high-CRI 97+ dimmable warm-to-daylight LED module.",
            "price": 245.00, "compare_at_price": 280.00, "stock": 16, "sku": "VHA-LMP-01",
            "image_url": "/src/assets/images/product_desk_lamp_1796041535322.jpg",
            "featured": True,
            "specs": {"Color Rendering": "CRI 97+ Flicker-Free", "Color Temp": "2700K - 5000K Stepless", "Reach": "72cm Articulated Arm"},
        },
        {
            "seller": sellers[1], "category": "workspace-lighting",
            "title": "Timberline Solid Walnut Dual Monitor Riser",
            "slug": "timberline-walnut-monitor-riser",
            "description": "Kiln-dried American black walnut desk shelf with powder-coated steel legs and integrated felt catch-all tray to organize keyboards and audio interfaces.",
            "price": 188.00, "compare_at_price": None, "stock": 13, "sku": "VHA-DSK-02",
            "image_url": "/images/products/monitor_riser.svg",
            "featured": False,
            "specs": {"Dimensions": "114cm x 23cm x 11cm", "Load Rating": "45kg Dual Monitor", "Wood": "FSC American Walnut"},
        },
        {
            "seller": sellers[0], "category": "workspace-lighting",
            "title": "Merino Felt & Leather Architectural Desk Mat",
            "slug": "merino-felt-leather-desk-mat",
            "description": "Acoustic 4mm German merino wool desk pad anchored by a vegetable-tanned leather cable pass-through edge. Softens typing acoustics and protects timber desks.",
            "price": 68.00, "compare_at_price": None, "stock": 42, "sku": "NAL-MAT-03",
            "image_url": "/images/products/desk_mat.svg",
            "featured": False,
            "specs": {"Size": "90cm x 40cm", "Thickness": "4mm Pressed Merino", "Backing": "Natural Cork Grip"},
        },
        {
            "seller": sellers[1], "category": "workspace-lighting",
            "title": "Halo Portable Cordless Table Lantern",
            "slug": "halo-portable-cordless-lantern",
            "description": "Rechargeable brass and frosted polycarbonate ambient lamp delivering 36 hours of warm 2400K glow with 3-stage touch dimming for studio or patio.",
            "price": 132.00, "compare_at_price": None, "stock": 3, "sku": "VHA-LMP-04",
            "image_url": "/images/products/table_lantern.svg",
            "featured": False,
            "specs": {"Runtime": "Up to 36 Hours", "Rating": "IP54 Weather Resistant", "Charging": "USB-C Fast Charge"},
        },

        # --- Outdoor & Craft (4) ---
        {
            "seller": sellers[3], "category": "outdoor-craft",
            "title": "Summit Double-Wall Titanium Camp Flask",
            "slug": "summit-titanium-camp-flask",
            "description": "Ultralight vacuum-insulated Grade 1 titanium 750ml bottle with leak-proof milled cap and burnt-orange silicone grip collar. Keeps beverages hot 12h or cold 24h.",
            "price": 74.00, "compare_at_price": 88.00, "stock": 34, "sku": "STO-FLK-01",
            "image_url": "/images/products/titanium_flask.svg",
            "featured": False,
            "specs": {"Capacity": "750ml", "Weight": "240g", "Material": "Grade 1 Japanese Titanium"},
        },
        {
            "seller": sellers[3], "category": "outdoor-craft",
            "title": "Cascade Waterproof Ripstop Shell Jacket",
            "slug": "cascade-waterproof-shell-jacket",
            "description": "Three-layer seam-taped alpine shell in deep navy recycled ripstop nylon with AquaGuard zippers, helmet-compatible storm hood, and underarm vents.",
            "price": 295.00, "compare_at_price": 345.00, "stock": 14, "sku": "STO-JKT-02",
            "image_url": "/images/products/shell_jacket.svg",
            "featured": False,
            "specs": {"Waterproof": "20,000mm 3-Layer Membrane", "Seams": "100% Micro-Taped", "Weight": "365g"},
        },
        {
            "seller": sellers[3], "category": "outdoor-craft",
            "title": "Tactile Grid Hardcover Field Notebook Trio",
            "slug": "tactile-grid-field-notebook-trio",
            "description": "Set of three Smyth-sewn lay-flat notebooks bound in navy buckram cloth with 120gsm fountain-pen-friendly dot-grid archival paper.",
            "price": 42.00, "compare_at_price": None, "stock": 50, "sku": "STO-NBK-03",
            "image_url": "/images/products/field_notebooks.svg",
            "featured": False,
            "specs": {"Pages": "192 Numbered Pages Each", "Paper": "120gsm Acid-Free Ivory", "Binding": "Lay-Flat Smyth-Sewn"},
        },
        {
            "seller": sellers[3], "category": "outdoor-craft",
            "title": "Alpine Ultralight Carbon Trekking Poles",
            "slug": "alpine-carbon-trekking-poles",
            "description": "Pair of 3-section folding high-modulus carbon fiber poles with natural cork ergonomic grips and tungsten carbide trail tips.",
            "price": 154.00, "compare_at_price": None, "stock": 0, "sku": "STO-POL-04",
            "image_url": "/images/products/trekking_poles.svg",
            "featured": False,
            "specs": {"Packed Length": "37cm Folding", "Weight": "390g per Pair", "Shaft": "100% 3K Carbon Fiber"},
        },
    ]

    created_products = []
    for pd in products_data:
        p = Product(
            seller_id=pd["seller"].id,
            category_id=cat_map[pd["category"]],
            title=pd["title"],
            slug=pd["slug"],
            description=pd["description"],
            specs=json.dumps(pd["specs"]),
            price=pd["price"],
            compare_at_price=pd["compare_at_price"],
            stock=pd["stock"],
            sku=pd["sku"],
            image_url=pd["image_url"],
            gallery_urls=json.dumps([pd["image_url"]]),
            is_active=True,
            featured=pd["featured"],
        )
        db.session.add(p)
        created_products.append(p)
    db.session.flush()

    # 5. Customer Saved Addresses
    addr_alice = Address(
        user_id=customers[0].id, label="Home", full_name="Alice Mercer",
        phone="+1 (415) 555-0132", line1="742 Evergreen Terrace, Apt 4B",
        line2="", city="San Francisco", state="CA", postal_code="94107",
        country="United States", is_default=True,
    )
    addr_alice_studio = Address(
        user_id=customers[0].id, label="Design Studio", full_name="Alice Mercer",
        phone="+1 (415) 555-0132", line1="450 Townsend St, Suite 310",
        line2="", city="San Francisco", state="CA", postal_code="94107",
        country="United States", is_default=False,
    )
    addr_marcus = Address(
        user_id=customers[1].id, label="Office", full_name="Marcus Chen",
        phone="+1 (646) 555-0174", line1="220 Mercer Street, Fl 5",
        line2="", city="New York", state="NY", postal_code="10012",
        country="United States", is_default=True,
    )
    db.session.add_all([addr_alice, addr_alice_studio, addr_marcus])
    db.session.flush()

    # 6. Historical Multi-Seller Orders & Payments (for analytics & tracking demos)
    historical_orders = [
        {
            "order_number": "MH-261124-1-A901F",
            "group_id": "CHK-SEED-MULTI01",
            "customer": customers[0],
            "seller": sellers[0],
            "address": addr_alice.to_dict(),
            "status": "delivered",
            "tracking": "TRK-998120441US",
            "days_ago": 8,
            "items": [(created_products[0], 1), (created_products[2], 1)],
        },
        {
            "order_number": "MH-261124-2-B402C",
            "group_id": "CHK-SEED-MULTI01",
            "customer": customers[0],
            "seller": sellers[1],
            "address": addr_alice.to_dict(),
            "status": "shipped",
            "tracking": "TRK-774190822US",
            "days_ago": 8,
            "items": [(created_products[16], 1)],
        },
        {
            "order_number": "MH-261127-3-C118D",
            "group_id": "CHK-SEED-002",
            "customer": customers[1],
            "seller": sellers[2],
            "address": addr_marcus.to_dict(),
            "status": "processing",
            "tracking": "",
            "days_ago": 3,
            "items": [(created_products[8], 1), (created_products[12], 1)],
        },
        {
            "order_number": "MH-261128-2-D551E",
            "group_id": "CHK-SEED-003",
            "customer": customers[2],
            "seller": sellers[1],
            "address": {"label": "Home", "full_name": "Elena Rostova", "phone": "+1 (305) 555-0155", "line1": "1100 Brickell Bay Dr", "line2": "Unit 1802", "city": "Miami", "state": "FL", "postal_code": "33131", "country": "United States"},
            "status": "confirmed",
            "tracking": "",
            "days_ago": 2,
            "items": [(created_products[4], 1)],
        },
        {
            "order_number": "MH-261129-4-E209A",
            "group_id": "CHK-SEED-004",
            "customer": customers[0],
            "seller": sellers[3],
            "address": addr_alice.to_dict(),
            "status": "delivered",
            "tracking": "TRK-552019488US",
            "days_ago": 5,
            "items": [(created_products[20], 2), (created_products[22], 1)],
        },
    ]

    for ho in historical_orders:
        subtotal = round(sum(float(prod.price) * qty for prod, qty in ho["items"]), 2)
        shipping = 0.0 if subtotal >= 150.0 else 9.95
        tax = round(subtotal * 0.08, 2)
        total = round(subtotal + shipping + tax, 2)
        created_dt = _days_ago(ho["days_ago"])

        order = Order(
            order_number=ho["order_number"],
            checkout_group_id=ho["group_id"],
            customer_id=ho["customer"].id,
            seller_id=ho["seller"].id,
            shipping_address_json=json.dumps(ho["address"]),
            status=ho["status"],
            subtotal=subtotal,
            shipping_fee=shipping,
            tax_amount=tax,
            total_amount=total,
            tracking_number=ho["tracking"],
            created_at=created_dt,
            updated_at=created_dt,
        )
        db.session.add(order)
        db.session.flush()

        for prod, qty in ho["items"]:
            db.session.add(
                OrderItem(
                    order_id=order.id,
                    product_id=prod.id,
                    product_title=prod.title,
                    product_image=prod.image_url,
                    unit_price=prod.price,
                    quantity=qty,
                    line_total=round(prod.price * qty, 2),
                )
            )

        db.session.add(
            Payment(
                checkout_group_id=ho["group_id"],
                order_id=order.id,
                customer_id=ho["customer"].id,
                amount=total,
                currency="USD",
                method="card",
                card_last4="4242",
                status="succeeded",
                transaction_ref=f"SIM-SEED-{order.id:04d}",
                created_at=created_dt,
            )
        )

    # 7. Authentic Reviews across products
    seed_reviews = [
        (0, customers[0], 5, "Reference-grade clarity and build", "The brushed aluminum hinges feel rock solid and the ANC cuts cabin noise completely without coloring the midrange."),
        (0, customers[1], 5, "Comfortable for 8-hour studio sessions", "Lambskin earpads stay cool all afternoon and multipoint switching between my workstation and phone is seamless."),
        (1, customers[2], 5, "Rich low-end for compact monitors", "Surprisingly authoritative bass for their footprint. USB-C input worked out of the box with zero hiss."),
        (2, customers[0], 5, "Best stock tactile switches I have typed on", "Heavy CNC aluminum body never shifts on the desk mat. The navy and orange accents look sharp."),
        (4, customers[2], 5, "Café-level microfoam in under 3 minutes", "Dual boiler stability makes morning back-to-back flat whites effortless. The walnut handles are gorgeous."),
        (4, customers[1], 4, "Solid PID precision", "Heats up fast and holds 93°C rock steady. Slightly heavy, so give it permanent counter space."),
        (5, customers[0], 5, "Controlled pour every morning", "The gooseneck spout flow rate is super predictable for V60 pours."),
        (8, customers[1], 5, "Heirloom-grade Tuscan leather", "Fits four days of winter wardrobe easily under airplane overhead bins. Brass buckles feel indestructible."),
        (8, customers[2], 5, "Patina already looks incredible", "Took this on three flights this month—zero scuffing and the padded laptop sleeve kept my MacBook safe."),
        (12, customers[1], 5, "Deep navy dial catches the light beautifully", "The orange sweep hand gives just enough visual energy. Keeps +2 seconds per day out of the box."),
        (12, customers[0], 5, "Proportions are spot on at 39mm", "Wears slim under a cuff and the stitched calfskin strap broke in within two days."),
        (16, customers[0], 5, "True color accuracy for architectural work", "Zero flicker even at 15% dimming and the counterweight joints stay exactly where you pose them."),
        (16, customers[2], 5, "Warm anodized finish elevates my desk", "Feels like a museum design piece while delivering serious task illumination."),
        (20, customers[0], 5, "Featherlight yet keeps coffee piping hot", "Zero metallic aftertaste thanks to titanium and survived a weekend cascade hike without a scratch."),
        (22, customers[1], 5, "Fountain pen ink never bleeds", "120gsm paper handles broad nibs with crisp shading. Buckram cover is tough enough for backpacks."),
    ]

    for prod_idx, user_obj, rating, title, comment in seed_reviews:
        db.session.add(
            Review(
                product_id=created_products[prod_idx].id,
                user_id=user_obj.id,
                rating=rating,
                title=title,
                comment=comment,
                is_approved=True,
                created_at=_days_ago(2),
            )
        )

    db.session.flush()
    for p in created_products:
        p.recalculate_rating()

    db.session.commit()


if __name__ == "__main__":
    from .app import create_app
    app = create_app()
    with app.app_context():
        seed_database(reset=True)
        print("MarketHub SQLite database seeded with 24 products, 5 sellers, 3 customers, and 1 admin.")
