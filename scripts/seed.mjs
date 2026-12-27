/**
 * Bechedaw.com — development-only database seed.
 *
 * Creates BetterAuth accounts (so passwords are hashed by BetterAuth itself)
 * and realistic marketplace data: categories, approved / pending / rejected /
 * sold listings, paid, shipped, delivered, refunded and abandoned orders,
 * Stripe payment records, reviews, seller applications, wishlists and
 * notifications.
 *
 * Usage:
 *   cd web && npm run seed        (reads web/.env)
 *
 * The script refuses to run in production and clears the marketplace
 * collections in the configured Bechedaw database before seeding. Never point
 * it at data you care about.
 */
import { MongoClient, ObjectId } from "mongodb";
import { auth } from "../src/lib/auth.js";

const BASE_USERS = [
  {
    key: "admin",
    name: "Nusrat Jahan",
    email: "admin@bechedaw.test",
    password: "AdminPass123",
    role: "admin",
    avatarSeed: "Nusrat Jahan",
    createdDaysAgo: 210,
  },
  {
    key: "seller",
    name: "Tanvir Ahmed",
    email: "seller@bechedaw.test",
    password: "SellerPass123",
    requestRole: "seller",
    role: "seller",
    sellerStatus: "approved",
    phone: "+8801711000001",
    address: "Shop 14, Multiplan Center, Elephant Road, Dhaka 1205",
    businessName: "Tanvir Tech Bazar",
    businessDescription:
      "Gadgets, phones and accessories from Dhaka. Every device is tested, cleaned and honestly graded before it goes live.",
    avatarSeed: "Tanvir Ahmed",
    createdDaysAgo: 200,
    approvedDaysAgo: 199,
  },
  {
    key: "seller2",
    name: "Farzana Rahman",
    email: "farzana@bechedaw.test",
    password: "SellerPass123",
    requestRole: "seller",
    role: "seller",
    sellerStatus: "approved",
    phone: "+8801711000002",
    address: "House 7, Road 11, Banani, Dhaka 1213",
    businessName: "Farzana's Closet",
    businessDescription:
      "Curated fashion, books and home decor from Banani. Mostly pre-loved pieces with plenty of life left.",
    avatarSeed: "Farzana Rahman",
    createdDaysAgo: 175,
    approvedDaysAgo: 174,
  },
  {
    key: "seller3",
    name: "Sabbir Hossain",
    email: "sabbir@bechedaw.test",
    password: "SellerPass123",
    requestRole: "seller",
    role: "seller",
    sellerStatus: "approved",
    phone: "+8801711000003",
    address: "Sector 7, Uttara, Dhaka 1230",
    businessName: "Sabbir Sports & Music",
    businessDescription:
      "Cricket gear, bicycles, instruments and everyday electronics for students and young professionals.",
    avatarSeed: "Sabbir Hossain",
    createdDaysAgo: 150,
    approvedDaysAgo: 149,
  },
  {
    key: "buyer",
    name: "Rafid Hasan",
    email: "buyer@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: null,
    phone: "+8801811000011",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    avatarSeed: "Rafid Hasan",
    createdDaysAgo: 120,
  },
  {
    key: "ayesha",
    name: "Ayesha Siddiqua",
    email: "ayesha@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: null,
    phone: "+8801811000012",
    address: "Flat 4B, GEC Circle, Chattogram 4000",
    avatarSeed: "Ayesha Siddiqua",
    createdDaysAgo: 90,
  },
  {
    key: "karim",
    name: "Karim Uddin",
    email: "karim@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: null,
    phone: "+8801811000013",
    address: "Zindabazar, Sylhet 3100",
    avatarSeed: "Karim Uddin",
    createdDaysAgo: 65,
  },
  {
    key: "nabila",
    name: "Nabila Islam",
    email: "nabila@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: null,
    phone: "+8801811000014",
    address: "House 9, Uttara Sector 4, Dhaka 1230",
    avatarSeed: "Nabila Islam",
    createdDaysAgo: 40,
  },
  {
    key: "imran",
    name: "Imran Kabir",
    email: "imran@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: "rejected",
    sellerRejectionNote: "The uploaded NID photo was unreadable. Please re-apply with a clear, full-page copy.",
    phone: "+8801811000015",
    address: "Mirpur 10, Dhaka 1216",
    avatarSeed: "Imran Kabir",
    createdDaysAgo: 22,
  },
  {
    key: "mim",
    name: "Mim Akter",
    email: "mim.seller@bechedaw.test",
    password: "SellerPass123",
    requestRole: "seller",
    role: "seller",
    sellerStatus: "pending",
    phone: "+8801711000004",
    address: "Chashara, Narayanganj 1400",
    businessName: "Mim Handmade Corner",
    businessDescription: "Hand-stitched jute bags, candles and personalised gifts made in Narayanganj.",
    avatarSeed: "Mim Akter",
    createdDaysAgo: 3,
  },
  {
    key: "banned",
    name: "Spam Account",
    email: "spam.account@bechedaw.test",
    password: "BuyerPass123",
    requestRole: "user",
    role: "user",
    sellerStatus: null,
    isBanned: true,
    banReason: "Repeated spam listings and abusive messages.",
    avatarSeed: "Spam Account",
    createdDaysAgo: 30,
  },
];

const CATEGORIES = [
  { name: "Mobile Phones", description: "Smartphones and feature phones, new and pre-owned.", photo: "1511707171634-5f897ff02aa9" },
  { name: "Computers & Laptops", description: "Laptops, desktops, monitors and accessories.", photo: "1496181133206-80ce9b88a853" },
  { name: "Electronics & Audio", description: "Headphones, speakers, cameras and smart gadgets.", photo: "1505740420928-5e560c06d30e" },
  { name: "Furniture & Home Decor", description: "Sofas, chairs, desks, lamps and home accessories.", photo: "1555041469-a586c61ea9bc" },
  { name: "Fashion & Beauty", description: "Clothing, shoes, bags, watches and personal care.", photo: "1445205170230-053b83016050" },
  { name: "Home & Kitchen", description: "Appliances, cookware and everyday kitchen essentials.", photo: "1556911220-bff31c812dba" },
  { name: "Books & Stationery", description: "Books, notebooks and study supplies.", photo: "1512820790803-83ca734da794" },
  { name: "Sports & Outdoors", description: "Cricket, football, cycling and outdoor gear.", photo: "1461896836934-ffe607ba8211" },
  { name: "Musical Instruments", description: "Guitars, keyboards and music accessories.", photo: "1510915361894-db8b60106cb1" },
  { name: "Kids & Toys", description: "Toys, games and kids' everyday essentials.", photo: "1558060370-d644479cb6f7" },
  { name: "Winter Wear", description: "Seasonal jackets and sweaters (hidden).", photo: "", isActive: false },
];

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
const avatar = (seed) =>
  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=15694b,27a271,14543d&textColor=ffffff&fontWeight=600`;

const NOW = new Date();

function daysAgo(days, hour = 11, minute = 0) {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour, minute, 0, 0);
  return d;
}

function hoursAgo(hours) {
  return new Date(NOW.getTime() - hours * 60 * 60 * 1000);
}

function assertDevOnly() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to seed a production environment. Unset NODE_ENV / VERCEL_ENV to run locally.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Copy web/.env.example to web/.env and fill it in.");
  }
  const dbName = process.env.MONGODB_DB_NAME || "bechedaw";
  if (!/bechedaw/i.test(dbName) && process.env.ALLOW_NON_BECHEDAW_DB !== "true") {
    throw new Error(
      `Refusing to seed database "${dbName}" because its name does not contain "bechedaw". Set ALLOW_NON_BECHEDAW_DB=true to override.`,
    );
  }
  return dbName;
}

async function createSeedUsers(mongoDb) {
  const users = mongoDb.collection("user");
  const created = {};
  for (const spec of BASE_USERS) {
    const result = await auth.api.signUpEmail({
      body: {
        email: spec.email,
        password: spec.password,
        name: spec.name,
        image: avatar(spec.avatarSeed),
        role: spec.requestRole || "user",
      },
    });
    const userId = result?.user?.id;
    if (!userId) throw new Error(`BetterAuth did not return a user for ${spec.email}.`);
    created[spec.key] = new ObjectId(userId);
  }

  // Remove the auto-sign-in sessions BetterAuth created during seeding so the
  // demo accounts start logged out.
  const ids = Object.values(created);
  await mongoDb.collection("session").deleteMany({ userId: { $in: ids } });
  await mongoDb.collection("account").updateMany(
    { userId: { $in: ids } },
    { $set: { updatedAt: NOW } },
  );

  for (const spec of BASE_USERS) {
    const _id = created[spec.key];
    const set = {
      name: spec.name,
      email: spec.email,
      image: avatar(spec.avatarSeed),
      role: spec.role,
      sellerStatus: spec.sellerStatus ?? null,
      phone: spec.phone || "",
      address: spec.address || "",
      businessName: spec.businessName || "",
      businessDescription: spec.businessDescription || "",
      sellerRejectionNote: spec.sellerRejectionNote || null,
      isBanned: Boolean(spec.isBanned),
      banReason: spec.banReason || null,
      bannedAt: spec.isBanned ? daysAgo(6) : null,
      emailVerified: true,
      createdAt: daysAgo(spec.createdDaysAgo, 10),
      updatedAt: NOW,
    };
    if (spec.approvedDaysAgo !== undefined) {
      set.approvedAt = daysAgo(spec.approvedDaysAgo, 12);
      set.approvedBy = created.admin;
    }
    await users.updateOne({ _id }, { $set: set });
  }

  return created;
}

async function seedMarketplace(mongoDb, userIds) {
  const categories = mongoDb.collection("categories");
  const listings = mongoDb.collection("listings");
  const orders = mongoDb.collection("orders");
  const payments = mongoDb.collection("payments");
  const reviews = mongoDb.collection("reviews");
  const applications = mongoDb.collection("sellerApplications");
  const notifications = mongoDb.collection("notifications");
  const users = mongoDb.collection("user");

  const userDocs = {};
  for (const doc of await users.find({ _id: { $in: Object.values(userIds) } }).toArray()) {
    userDocs[doc._id.toString()] = doc;
  }
  const user = (key) => userDocs[userIds[key].toString()];

  // ── Categories ─────────────────────────────────────────────────────────
  const categoryIds = {};
  const categoryDocs = CATEGORIES.map((category) => {
    const _id = new ObjectId();
    categoryIds[category.name] = _id;
    return {
      _id,
      name: category.name,
      description: category.description,
      image: category.photo ? photo(category.photo) : "",
      isActive: category.isActive !== false,
      createdAt: daysAgo(212, 9),
      updatedAt: daysAgo(212, 9),
    };
  });
  await categories.insertMany(categoryDocs);
  const categoryId = (name) => categoryIds[name];

  // ── Listings ───────────────────────────────────────────────────────────
  const listingByKey = {};
  const listingDocs = [];
  const listingId = (key) => listingByKey[key]._id;

  function addListing({
    key,
    seller,
    category,
    title,
    description,
    price,
    condition,
    location,
    images,
    status = "approved",
    featured = false,
    views = 0,
    createdDaysAgo,
    createdHoursAgo,
    approvedDaysAgo,
    rejectedDaysAgo,
    rejectionReason = null,
  }) {
    const createdAt = createdHoursAgo !== undefined ? hoursAgo(createdHoursAgo) : daysAgo(createdDaysAgo, 10);
    const doc = {
      _id: new ObjectId(),
      title,
      description,
      categoryId: categoryId(category),
      condition,
      price,
      location,
      images: images.map(photo),
      sellerId: userIds[seller],
      status,
      isFeatured: status === "approved" ? Boolean(featured) : false,
      views,
      rejectionReason,
      isDeleted: false,
      createdAt,
      updatedAt: createdAt,
      approvedAt: null,
      moderatedAt: null,
      moderatedBy: null,
      soldAt: null,
      soldToOrderId: null,
      soldToBuyerId: null,
    };
    if (status === "approved" || status === "sold") {
      const approvedAt = approvedDaysAgo !== undefined ? daysAgo(approvedDaysAgo, 12) : createdAt;
      doc.approvedAt = approvedAt;
      doc.moderatedAt = approvedAt;
      doc.moderatedBy = userIds.admin;
    }
    if (status === "rejected") {
      doc.moderatedAt = daysAgo(rejectedDaysAgo ?? createdDaysAgo - 1, 14);
      doc.moderatedBy = userIds.admin;
    }
    listingByKey[key] = doc;
    listingDocs.push(doc);
    return doc;
  }

  // Tanvir Tech Bazar (seller 1)
  addListing({
    key: "iphone13",
    seller: "seller",
    category: "Mobile Phones",
    title: "iPhone 13 128GB — Midnight, boxed with cable",
    description:
      "Factory unlocked iPhone 13 in Midnight. Battery health is 91%, Face ID and all cameras work perfectly. Comes with the original box, a USB-C to Lightning cable and a clear case. Minor hairline mark on the frame (see second photo), screen is flawless with a tempered glass protector fitted since day one.",
    price: 58500,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1592750475338-74b7b21085ab", "1632661674596-df8be070a5c5"],
    featured: true,
    views: 342,
    createdDaysAgo: 20,
    approvedDaysAgo: 19,
  });
  addListing({
    key: "macbook",
    seller: "seller",
    category: "Computers & Laptops",
    title: "MacBook Air M1 8GB/256GB — 92% battery health",
    description:
      "Space Grey MacBook Air M1 (2020) with 8GB RAM and 256GB SSD. Battery cycle count is 184 and health is 92%. Perfect for university, coding and design work. Ships with a 30W charger and a sleeve. No dents, keyboard and trackpad are like new.",
    price: 82500,
    condition: "used",
    location: "Dhanmondi, Dhaka",
    images: ["1517336714731-489689fd1ca8", "1496181133206-80ce9b88a853"],
    featured: true,
    views: 289,
    createdDaysAgo: 33,
    approvedDaysAgo: 32,
  });
  addListing({
    key: "sony",
    seller: "seller",
    category: "Electronics & Audio",
    title: "Sony WH-1000XM4 noise cancelling headphones",
    description:
      "Sony WH-1000XM4 in black with the hard travel case, charging cable and airplane adapter. Earpads are clean and recently replaced. Noise cancelling, touch controls and multipoint pairing all work flawlessly.",
    price: 21500,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1505740420928-5e560c06d30e"],
    views: 214,
    createdDaysAgo: 11,
    approvedDaysAgo: 10,
  });
  addListing({
    key: "galaxy",
    seller: "seller",
    category: "Mobile Phones",
    title: "Samsung Galaxy A54 5G 8/128GB — official warranty",
    description:
      "Official Bangladesh warranty Galaxy A54 5G in Awesome Violet. Refurbished by Samsung with a new display assembly, so it looks and works like new. Dual SIM, 128GB storage, 8GB RAM and a 50MP OIS camera. Box, cable and invoice included.",
    price: 34500,
    condition: "refurbished",
    location: "Mirpur, Dhaka",
    images: ["1610945265064-0e34e5519bbf"],
    views: 98,
    createdDaysAgo: 8,
    approvedDaysAgo: 7,
  });
  addListing({
    key: "ps5",
    seller: "seller",
    category: "Electronics & Audio",
    title: "PlayStation 5 Slim Disc Edition with 2 controllers",
    description:
      "PS5 Slim Disc Edition bought from Sony Center in early 2026. Lightly used in a smoke-free home. Includes two DualSense controllers, all cables and the original box. No coil whine, no crashes and the disc drive reads perfectly.",
    price: 62000,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1606144042614-b2417e99c4e3"],
    featured: true,
    views: 412,
    createdDaysAgo: 15,
    approvedDaysAgo: 14,
  });
  addListing({
    key: "canon",
    seller: "seller",
    category: "Electronics & Audio",
    title: "Canon EOS 200D DSLR with 18-55mm STM lens",
    description:
      "Canon EOS 200D in excellent condition with the 18-55mm STM kit lens, battery, charger and a 32GB SD card. Shutter count is under 9,000. Ideal first DSLR for a student photographer. Everything works exactly as it should.",
    price: 42000,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1516035069371-29a1b244cc32"],
    views: 318,
    createdDaysAgo: 160,
    approvedDaysAgo: 159,
  });
  addListing({
    key: "watch",
    seller: "seller",
    category: "Electronics & Audio",
    title: "Apple Watch Series 8 45mm GPS — midnight aluminium",
    description:
      "Apple Watch Series 8 45mm GPS model in midnight with a midnight sport band and a woven nylon band. Battery health 89%, always-on display is sharp and the screen has no scratches. Charging puck included.",
    price: 32000,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1546868871-7041f2a55e12", "1523275335684-37898b6baf30"],
    views: 276,
    createdDaysAgo: 134,
    approvedDaysAgo: 133,
  });
  addListing({
    key: "oneplus",
    seller: "seller",
    category: "Mobile Phones",
    title: "OnePlus Nord CE 3 Lite 8/128GB",
    description:
      "OnePlus Nord CE 3 Lite in Pastel Lime, dual SIM, 8GB RAM with 128GB storage. Smooth 120Hz display and 67W fast charging. Small scuff on the bottom corner, otherwise great working order. Sold with a clear case and charger.",
    price: 24500,
    condition: "used",
    location: "Dhanmondi, Dhaka",
    images: ["1598327105666-5b89351aff97"],
    views: 156,
    createdDaysAgo: 60,
    approvedDaysAgo: 59,
  });
  addListing({
    key: "redmi",
    seller: "seller",
    category: "Mobile Phones",
    title: "Xiaomi Redmi Note 13 8/256GB — open box",
    description:
      "Redmi Note 13 open box unit, never used with a SIM. 8GB RAM, 256GB storage, 108MP camera. Box and charger included.",
    price: 21800,
    condition: "like-new",
    location: "Dhanmondi, Dhaka",
    images: ["1511707171634-5f897ff02aa9"],
    status: "rejected",
    views: 0,
    createdDaysAgo: 5,
    rejectedDaysAgo: 4,
    rejectionReason: "Photos are blurry and the IMEI is not visible. Please add sharper photos showing the box and IMEI label.",
  });
  addListing({
    key: "soundcore",
    seller: "seller",
    category: "Electronics & Audio",
    title: "Anker Soundcore Life Q30 — brand new, sealed",
    description:
      "Brand new, sealed Anker Soundcore Life Q30 hybrid active noise cancelling headphones in midnight blue. 40-hour battery, hi-res certified drivers and multipoint pairing. Gift box included, unwanted gift.",
    price: 6500,
    condition: "new",
    location: "Dhanmondi, Dhaka",
    images: ["1546435770-a3e426bf472b"],
    status: "pending",
    views: 0,
    createdHoursAgo: 22,
  });
  addListing({
    key: "jbl",
    seller: "seller",
    category: "Electronics & Audio",
    title: "JBL Go 3 portable Bluetooth speaker",
    description:
      "JBL Go 3 in blue, brand new and sealed. Waterproof IP67 body, punchy JBL Pro Sound and 5 hours of playtime. Ideal for travel and rooftop adda.",
    price: 4200,
    condition: "new",
    location: "Dhanmondi, Dhaka",
    images: ["1608043152269-423dbba4e7e1"],
    views: 73,
    createdDaysAgo: 42,
    approvedDaysAgo: 41,
  });

  // Farzana's Closet (seller 2)
  addListing({
    key: "sofa",
    seller: "seller2",
    category: "Furniture & Home Decor",
    title: "L-shaped 5-seater fabric sofa — olive green",
    description:
      "Comfortable L-shaped 5-seater sofa upholstered in premium olive green fabric. Solid mahogany frame, high-density foam cushions and removable covers. Used in a clean, pet-free Gulshan apartment for two years. Delivery inside Dhaka can be arranged at cost.",
    price: 38500,
    condition: "used",
    location: "Gulshan, Dhaka",
    images: ["1555041469-a586c61ea9bc", "1540574163026-643ea20ade25"],
    featured: true,
    views: 520,
    createdDaysAgo: 16,
    approvedDaysAgo: 15,
  });
  addListing({
    key: "desk",
    seller: "seller2",
    category: "Furniture & Home Decor",
    title: "Solid sheesham wood study desk with drawers",
    description:
      "Compact sheesham wood study desk with two drawers and a cable grommet. Fits a 15-inch laptop and a lamp comfortably. Hand-polished finish from Srimangal, minimal wear on the top surface.",
    price: 12500,
    condition: "like-new",
    location: "Banani, Dhaka",
    images: ["1518455027359-f3f8164ba6bd"],
    views: 143,
    createdDaysAgo: 13,
    approvedDaysAgo: 12,
  });
  addListing({
    key: "saree",
    seller: "seller2",
    category: "Fashion & Beauty",
    title: "Jamdani cotton saree — handloom, deep indigo",
    description:
      "Handwoven half-silk Jamdani saree in deep indigo with silver zari motifs. Bought directly from a weaver in Rupganj, worn once for a family wedding. Blouse piece included, dry-cleaned and ready to wear.",
    price: 4200,
    condition: "new",
    location: "Banani, Dhaka",
    images: ["1490481651871-ab68de25d43d"],
    views: 188,
    createdDaysAgo: 7,
    approvedDaysAgo: 6,
  });
  addListing({
    key: "nike",
    seller: "seller2",
    category: "Fashion & Beauty",
    title: "Nike Air Zoom Pegasus 39 — UK 9, barely worn",
    description:
      "Original Nike Air Zoom Pegasus 39 running shoes in black/white, UK size 9. Worn for three indoor gym sessions only. No creasing, clean soles, original box included.",
    price: 9500,
    condition: "like-new",
    location: "Banani, Dhaka",
    images: ["1542291026-7eec264c27ff"],
    views: 246,
    createdDaysAgo: 101,
    approvedDaysAgo: 100,
  });
  addListing({
    key: "lamp",
    seller: "seller2",
    category: "Furniture & Home Decor",
    title: "Vintage brass table lamp with glass shade",
    description:
      "Vintage brass table lamp with an amber glass shade, recently rewired with new cord and plug. Gives a warm glow for reading corners. Minor patina on the base which adds to the character.",
    price: 3800,
    condition: "used",
    location: "Banani, Dhaka",
    images: ["1507473885765-e6ed057f782c"],
    views: 121,
    createdDaysAgo: 72,
    approvedDaysAgo: 71,
  });
  addListing({
    key: "books",
    seller: "seller2",
    category: "Books & Stationery",
    title: "The Alchemist + 4 classic paperback bundle",
    description:
      "Five well-loved paperbacks: The Alchemist, The Old Man and the Sea, Animal Farm, The Great Gatsby and Man's Search for Meaning. Clean pages with occasional pencil notes in two books. Perfect for a book club starter.",
    price: 1800,
    condition: "used",
    location: "Banani, Dhaka",
    images: ["1512820790803-83ca734da794", "1519682337058-a94d519337bc"],
    views: 134,
    createdDaysAgo: 46,
    approvedDaysAgo: 45,
  });
  addListing({
    key: "bag",
    seller: "seller2",
    category: "Fashion & Beauty",
    title: "Handmade jute tote bag — hand-painted floral",
    description:
      "Handmade jute tote bag with hand-painted floral art and a padded inner pocket for a 14-inch laptop. Fairly traded and sourced directly from artisans in Tangail. Brand new, never used.",
    price: 1250,
    condition: "new",
    location: "Banani, Dhaka",
    images: ["1590874103328-eac38a683ce7"],
    status: "pending",
    views: 0,
    createdDaysAgo: 2,
  });
  addListing({
    key: "messenger",
    seller: "seller2",
    category: "Fashion & Beauty",
    title: "Leather laptop messenger bag — fits 15-inch",
    description:
      "Genuine cowhide leather messenger bag in tan brown with a padded compartment for a 15-inch laptop. Solid brass buckles and a detachable shoulder strap. Lightly used for one semester with a lovely natural patina.",
    price: 4800,
    condition: "used",
    location: "Banani, Dhaka",
    images: ["1553062407-98eeb64c6a62"],
    views: 76,
    createdDaysAgo: 28,
    approvedDaysAgo: 27,
  });

  // Sabbir Sports & Music (seller 3)
  addListing({
    key: "bat",
    seller: "seller3",
    category: "Sports & Outdoors",
    title: "SS Kashmir Willow cricket bat — full size, English willow grip",
    description:
      "SS Gladiator Kashmir Willow bat, full size SH, used for one season of club cricket. Clean toe, no cracks, new English willow grip fitted. Comes with a full-length bat cover.",
    price: 5200,
    condition: "like-new",
    location: "Uttara, Dhaka",
    images: ["1531415074968-036ba1b575da"],
    views: 131,
    createdDaysAgo: 14,
    approvedDaysAgo: 13,
  });
  addListing({
    key: "bike",
    seller: "seller3",
    category: "Sports & Outdoors",
    title: "Hero Sprint 26T mountain bike — 21-speed",
    description:
      "Hero Sprint 26T with 21-speed Shimano gears, front suspension and dual disc brakes. Recently serviced: new chain, brake pads and tyres. Great commuter or weekend bike for Uttara–Airport Road.",
    price: 16800,
    condition: "used",
    location: "Uttara, Dhaka",
    images: ["1485965120184-e220f721d03e"],
    views: 267,
    createdDaysAgo: 24,
    approvedDaysAgo: 23,
  });
  addListing({
    key: "guitar",
    seller: "seller3",
    category: "Musical Instruments",
    title: "Yamaha F310 acoustic guitar with padded bag",
    description:
      "Yamaha F310 full-size acoustic guitar, original rosewood fretboard and spruce top. Played at home for eight months, strings replaced last week and action set low. Includes padded gig bag, capo and picks.",
    price: 18500,
    condition: "like-new",
    location: "Uttara, Dhaka",
    images: ["1510915361894-db8b60106cb1", "1525201548942-d8732f6617a0"],
    featured: true,
    views: 401,
    createdDaysAgo: 9,
    approvedDaysAgo: 8,
  });
  addListing({
    key: "yonex",
    seller: "seller3",
    category: "Sports & Outdoors",
    title: "Yonex badminton racket pair with grip tape",
    description:
      "Two Yonex GR-303 badminton rackets, aluminium frame, pre-strung and ready to play. One has a fresh overgrip, both come with their original covers. Great for beginners and park games.",
    price: 3600,
    condition: "like-new",
    location: "Uttara, Dhaka",
    images: ["1626224583764-f87db24ac4ea"],
    views: 109,
    createdDaysAgo: 30,
    approvedDaysAgo: 29,
  });
  addListing({
    key: "monitor",
    seller: "seller3",
    category: "Computers & Laptops",
    title: "Dell 24-inch IPS monitor — 1080p, HDMI + VGA",
    description:
      "Dell P2419H 24-inch full-HD IPS monitor with slim bezels, tilt and height adjustable stand. No dead pixels, no scratches. Includes HDMI cable and power cord. Ideal for work from home or a dual-monitor setup.",
    price: 14500,
    condition: "like-new",
    location: "Uttara, Dhaka",
    images: ["1527443224154-c4a3942d3acf"],
    views: 164,
    createdDaysAgo: 18,
    approvedDaysAgo: 17,
  });
  addListing({
    key: "chess",
    seller: "seller3",
    category: "Kids & Toys",
    title: "Wooden chess set — magnetic folding board",
    description:
      "Tournament-size folding wooden chess set with magnetic pieces and algebraic notation. Board doubles as storage for the pieces. Brand new, box opened only to photograph.",
    price: 2200,
    condition: "new",
    location: "Uttara, Dhaka",
    images: ["1529699211952-734e80c4d42b"],
    views: 54,
    createdDaysAgo: 6,
    approvedDaysAgo: 5,
  });
  addListing({
    key: "blocks",
    seller: "seller3",
    category: "Kids & Toys",
    title: "Wooden building blocks set — 80 pieces, non-toxic paint",
    description:
      "80-piece wooden building blocks set in a cotton storage bag. Smooth edges, water-based non-toxic paint and age-appropriate shapes for ages 3+. Brand new, sealed box.",
    price: 2450,
    condition: "new",
    location: "Uttara, Dhaka",
    images: ["1558060370-d644479cb6f7"],
    views: 88,
    createdDaysAgo: 4,
    approvedDaysAgo: 3,
  });

  // ── Orders, payments & reviews ─────────────────────────────────────────
  const orderDocs = [];
  const paymentDocs = [];
  const reviewDocs = [];
  const orderByKey = {};

  function addSaleOrder({
    key,
    buyerKey,
    listingKey,
    status,
    paymentStatus,
    createdDaysAgo,
    paidDaysAgo = null,
    shippedDaysAgo = null,
    deliveredDaysAgo = null,
    cancelledDaysAgo = null,
    cancelReason = null,
    refundedDaysAgo = null,
    refundReason = null,
    refundId = null,
    failedPayment = false,
    paymentRecord = true,
    review = null,
  }) {
    const buyer = user(buyerKey);
    const listing = listingByKey[listingKey];
    const seller = userDocs[listing.sellerId.toString()];
    const orderId = new ObjectId();
    const createdAt = daysAgo(createdDaysAgo, 10);
    const paidAt = paidDaysAgo !== null ? daysAgo(paidDaysAgo, 10, 35) : null;
    const shippedAt = shippedDaysAgo !== null ? daysAgo(shippedDaysAgo, 13) : null;
    const deliveredAt = deliveredDaysAgo !== null ? daysAgo(deliveredDaysAgo, 16) : null;
    const cancelledAt = cancelledDaysAgo !== null ? daysAgo(cancelledDaysAgo, 10, 20) : null;
    const refundedAt = refundedDaysAgo !== null ? daysAgo(refundedDaysAgo, 17) : null;
    const transactionId = paidAt ? `seed_txn_${key}` : null;
    const sessionId = paymentRecord ? `cs_test_seed_${key}` : null;
    const amount = listing.price;

    const order = {
      _id: orderId,
      buyerId: buyer._id,
      sellerId: listing.sellerId,
      listingId: listing._id,
      amount,
      currency: "bdt",
      shippingAddress: buyer.address,
      phone: buyer.phone,
      buyerName: buyer.name,
      buyerEmail: buyer.email,
      sellerName: seller.name,
      listingSnapshot: {
        title: listing.title,
        image: listing.images[0],
        condition: listing.condition,
        location: listing.location,
        price: listing.price,
      },
      status,
      paymentStatus,
      paymentMethod: "stripe",
      stripeSessionId: sessionId,
      transactionId,
      stripePaymentIntentId: null,
      paidAt,
      shippedAt,
      deliveredAt,
      cancelledAt,
      cancelReason,
      refundId,
      refundedAt,
      refundReason,
      createdAt,
      updatedAt: refundedAt || cancelledAt || deliveredAt || shippedAt || paidAt || createdAt,
    };
    orderDocs.push(order);
    orderByKey[key] = order;

    if (paymentStatus === "paid" || paymentStatus === "refunded") {
      listing.status = "sold";
      listing.isFeatured = false;
      listing.soldAt = paidAt;
      listing.soldToOrderId = orderId;
      listing.soldToBuyerId = buyer._id;
      listing.updatedAt = refundedAt || paidAt;
    }

    if (paymentRecord) {
      const recordStatus =
        paymentStatus === "refunded" ? "refunded" : paymentStatus === "failed" ? "failed" : paymentStatus === "paid" ? "paid" : "pending";
      const gatewayStatus = recordStatus === "paid" || recordStatus === "refunded" ? "complete" : recordStatus === "failed" ? "expired" : "open";
      const gatewayPaymentStatus = recordStatus === "paid" || recordStatus === "refunded" ? "paid" : "unpaid";
      const paymentCreatedAt = new Date(createdAt.getTime() + 70 * 1000);
      paymentDocs.push({
        _id: new ObjectId(),
        orderId,
        buyerId: buyer._id,
        sellerId: listing.sellerId,
        listingId: listing._id,
        buyerName: buyer.name,
        buyerEmail: buyer.email,
        sellerName: seller.name,
        listingTitle: listing.title,
        amount,
        currency: "bdt",
        method: "stripe",
        status: recordStatus,
        failureReason:
          recordStatus === "failed"
            ? "card_declined"
            : null,
        stripeSessionId: sessionId,
        checkoutUrl: sessionId ? `https://checkout.stripe.com/c/pay/${sessionId}` : null,
        transactionId,
        stripePaymentIntentId: null,
        gatewayResponse: {
          sessionId,
          status: gatewayStatus,
          paymentStatus: gatewayPaymentStatus,
          amountTotal: Math.round(amount * 100),
          currency: "bdt",
          clientReferenceId: orderId.toString(),
          paymentIntentId: null,
          customerEmail: buyer.email,
          metadata: {
            orderId: orderId.toString(),
            listingId: listing._id.toString(),
            buyerId: buyer._id.toString(),
            sellerId: listing.sellerId.toString(),
            buyerEmail: buyer.email,
            productTitle: listing.title,
            amount: String(amount),
            amountSmallestUnit: String(Math.round(amount * 100)),
            currency: "bdt",
          },
          created: Math.floor(paymentCreatedAt.getTime() / 1000),
          expiresAt: null,
        },
        paidAt,
        verifiedAt: paidAt,
        verifiedBy: paidAt ? buyer._id : null,
        refundId,
        refundedAt,
        refundReason,
        refundedBy: refundedAt ? userIds.admin : null,
        createdAt: paymentCreatedAt,
        updatedAt: refundedAt || paidAt || paymentCreatedAt,
      });
    }

    if (review) {
      reviewDocs.push({
        _id: new ObjectId(),
        orderId,
        listingId: listing._id,
        sellerId: listing.sellerId,
        buyerId: buyer._id,
        reviewerId: buyer._id,
        rating: review.rating,
        comment: review.comment,
        reviewerName: buyer.name,
        reviewerImage: buyer.image,
        sellerName: seller.name,
        listingTitle: listing.title,
        listingSnapshot: order.listingSnapshot,
        createdAt: daysAgo(review.daysAgo, 19),
        updatedAt: daysAgo(review.daysAgo, 19),
      });
    }

    return order;
  }

  // Delivered + reviewed (Ayesha buys the Canon DSLR)
  addSaleOrder({
    key: "o1",
    buyerKey: "ayesha",
    listingKey: "canon",
    status: "delivered",
    paymentStatus: "paid",
    createdDaysAgo: 150,
    paidDaysAgo: 150,
    shippedDaysAgo: 146,
    deliveredDaysAgo: 141,
    review: {
      rating: 5,
      comment:
        "The camera arrived exactly as described and was packed so carefully. Tanvir bhai even shared a short video before shipping. My first DSLR and I could not be happier!",
      daysAgo: 139,
    },
  });

  // Delivered + reviewed (Rafid buys the Apple Watch)
  addSaleOrder({
    key: "o2",
    buyerKey: "buyer",
    listingKey: "watch",
    status: "delivered",
    paymentStatus: "paid",
    createdDaysAgo: 124,
    paidDaysAgo: 124,
    shippedDaysAgo: 121,
    deliveredDaysAgo: 116,
    review: {
      rating: 4,
      comment:
        "Battery health was 89% just like the listing said. The extra woven band was a nice surprise. Shipping took one day longer than promised, but the watch itself is spotless.",
      daysAgo: 114,
    },
  });

  // Delivered + reviewed (Karim buys the Nike shoes)
  addSaleOrder({
    key: "o3",
    buyerKey: "karim",
    listingKey: "nike",
    status: "delivered",
    paymentStatus: "paid",
    createdDaysAgo: 95,
    paidDaysAgo: 95,
    shippedDaysAgo: 92,
    deliveredDaysAgo: 87,
    review: {
      rating: 5,
      comment:
        "Genuine Pegasus 39 and genuinely barely worn. Farzana apu answered all my sizing questions before I paid. Delivered to Sylhet in three days.",
      daysAgo: 85,
    },
  });

  // Paid + shipped, waiting for buyer to confirm delivery (Rafid buys the lamp)
  addSaleOrder({
    key: "o4",
    buyerKey: "buyer",
    listingKey: "lamp",
    status: "shipped",
    paymentStatus: "paid",
    createdDaysAgo: 62,
    paidDaysAgo: 62,
    shippedDaysAgo: 60,
  });

  // Delivered, not reviewed yet (Ayesha buys the book bundle → awaiting review)
  addSaleOrder({
    key: "o5",
    buyerKey: "ayesha",
    listingKey: "books",
    status: "delivered",
    paymentStatus: "paid",
    createdDaysAgo: 38,
    paidDaysAgo: 38,
    shippedDaysAgo: 35,
    deliveredDaysAgo: 30,
  });

  // Delivered + reviewed (Karim buys the Yonex rackets)
  addSaleOrder({
    key: "o6",
    buyerKey: "karim",
    listingKey: "yonex",
    status: "delivered",
    paymentStatus: "paid",
    createdDaysAgo: 17,
    paidDaysAgo: 17,
    shippedDaysAgo: 14,
    deliveredDaysAgo: 10,
    review: {
      rating: 4,
      comment:
        "Both rackets were exactly as pictured and the grips feel great. Good value for a pair. Would buy from Sabbir again.",
      daysAgo: 8,
    },
  });

  // Paid + confirmed, seller needs to ship (Rafid buys the Dell monitor)
  addSaleOrder({
    key: "o7",
    buyerKey: "buyer",
    listingKey: "monitor",
    status: "confirmed",
    paymentStatus: "paid",
    createdDaysAgo: 4,
    paidDaysAgo: 4,
  });

  // Unpaid pending order with a checkout session (Ayesha buys the messenger bag)
  addSaleOrder({
    key: "o8",
    buyerKey: "ayesha",
    listingKey: "messenger",
    status: "pending",
    paymentStatus: "unpaid",
    createdDaysAgo: 1,
  });

  // Cancelled before payment (Karim started an order for the study desk)
  addSaleOrder({
    key: "o9",
    buyerKey: "karim",
    listingKey: "desk",
    status: "cancelled",
    paymentStatus: "unpaid",
    createdDaysAgo: 9,
    cancelledDaysAgo: 9,
    cancelReason: "Cancelled by buyer",
    paymentRecord: false,
  });

  // Delivered, then refunded by admin (Ayesha buys the OnePlus)
  addSaleOrder({
    key: "o10",
    buyerKey: "ayesha",
    listingKey: "oneplus",
    status: "refunded",
    paymentStatus: "refunded",
    createdDaysAgo: 52,
    paidDaysAgo: 52,
    shippedDaysAgo: 49,
    deliveredDaysAgo: 44,
    refundedDaysAgo: 40,
    refundReason: "The screen protector was cracked on arrival. Buyer and seller agreed on a return and full refund.",
    refundId: "seed_refund_o10",
  });

  // Abandoned checkout with a failed payment (Karim tries to buy the JBL speaker)
  addSaleOrder({
    key: "o11",
    buyerKey: "karim",
    listingKey: "jbl",
    status: "cancelled",
    paymentStatus: "failed",
    createdDaysAgo: 21,
    cancelledDaysAgo: 21,
    cancelReason: "Payment failed",
    failedPayment: true,
  });

  // ── Insert marketplace documents ───────────────────────────────────────
  await listings.insertMany(listingDocs);
  await orders.insertMany(orderDocs);
  await payments.insertMany(paymentDocs);
  await reviews.insertMany(reviewDocs);

  // ── Wishlists ──────────────────────────────────────────────────────────
  const wishlists = {
    buyer: ["iphone13", "macbook", "sofa", "guitar", "messenger"],
    ayesha: ["ps5", "saree"],
    karim: ["sofa", "iphone13"],
  };
  for (const [userKey, keys] of Object.entries(wishlists)) {
    await users.updateOne(
      { _id: userIds[userKey] },
      { $set: { wishlist: keys.map((key) => listingId(key)), updatedAt: NOW } },
    );
  }

  // ── Seller applications ────────────────────────────────────────────────
  const tanvir = user("seller");
  const farzana = user("seller2");
  const sabbir = user("seller3");

  await applications.insertMany([
    {
      _id: new ObjectId(),
      userId: tanvir._id,
      businessName: "Tanvir Tech Bazar",
      businessDescription: tanvir.businessDescription,
      nidOrDocument: "1993-XXXX-XXXX-1042 · NID copy verified at Multiplan Center meetup",
      status: "approved",
      reviewedBy: userIds.admin,
      reviewedAt: daysAgo(199, 12),
      reviewNote: "Business details verified. Welcome to Bechedaw!",
      createdAt: daysAgo(200, 15),
      updatedAt: daysAgo(199, 12),
    },
    {
      _id: new ObjectId(),
      userId: farzana._id,
      businessName: "Farzana's Closet",
      businessDescription: farzana.businessDescription,
      nidOrDocument: "1990-XXXX-XXXX-3388 · NID and TIN both verified",
      status: "approved",
      reviewedBy: userIds.admin,
      reviewedAt: daysAgo(174, 12),
      reviewNote: "Verified. Welcome aboard!",
      createdAt: daysAgo(175, 15),
      updatedAt: daysAgo(174, 12),
    },
    {
      _id: new ObjectId(),
      userId: sabbir._id,
      businessName: "Sabbir Sports & Music",
      businessDescription: sabbir.businessDescription,
      nidOrDocument: "1995-XXXX-XXXX-7710 · NID verified",
      status: "approved",
      reviewedBy: userIds.admin,
      reviewedAt: daysAgo(149, 12),
      reviewNote: "Approved — good luck with your listings!",
      createdAt: daysAgo(150, 15),
      updatedAt: daysAgo(149, 12),
    },
    {
      _id: new ObjectId(),
      userId: userIds.nabila,
      businessName: "Nabila Book Nook",
      businessDescription:
        "Second-hand academic books, original novels and stationery bundles for students in Uttara and Tongi. Every book is checked page by page.",
      nidOrDocument: "1997-XXXX-XXXX-4821 · Clear NID photo and student ID attached",
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
      createdAt: daysAgo(2, 15),
      updatedAt: daysAgo(2, 15),
    },
    {
      _id: new ObjectId(),
      userId: userIds.imran,
      businessName: "Kabir Gadget Hub",
      businessDescription:
        "Refurbished accessories and phone spare parts. I want to sell power banks, chargers and cases in Mirpur.",
      nidOrDocument: "1992-XXXX-XXXX-7734 · Blurry NID upload",
      status: "rejected",
      reviewedBy: userIds.admin,
      reviewedAt: daysAgo(14, 12),
      reviewNote: "The uploaded NID photo was unreadable. Please re-apply with a clear, full-page copy.",
      createdAt: daysAgo(16, 15),
      updatedAt: daysAgo(14, 12),
    },
  ]);

  // ── Notifications ──────────────────────────────────────────────────────
  const notificationDocs = [];
  let notificationCounter = 0;
  function notify({ userKey, type, title, message, link, refId, read = false, at }) {
    notificationCounter += 1;
    const createdAt = at || hoursAgo(notificationCounter * 2);
    notificationDocs.push({
      _id: new ObjectId(),
      userId: userIds[userKey],
      type,
      title,
      message,
      link,
      refId,
      read,
      readAt: read ? new Date(createdAt.getTime() + 30 * 60 * 1000) : null,
      createdAt,
    });
  }

  // Rafid (main buyer)
  notify({
    userKey: "buyer",
    type: "payment_success",
    title: "Payment successful",
    message: `Your payment of ৳${orderByKey.o2.amount.toLocaleString("en-US")} for "${listingByKey.watch.title}" was confirmed. Order #${orderByKey.o2._id.toString().slice(-6).toUpperCase()} is now confirmed.`,
    link: `/dashboard/user/orders/${orderByKey.o2._id}`,
    refId: orderByKey.o2._id,
    read: true,
    at: daysAgo(124, 10, 36),
  });
  notify({
    userKey: "buyer",
    type: "order_shipped",
    title: "Order shipped",
    message: `"${listingByKey.lamp.title}" has been shipped by the seller. Mark it as delivered once you receive it.`,
    link: `/dashboard/user/orders/${orderByKey.o4._id}`,
    refId: orderByKey.o4._id,
    read: false,
    at: daysAgo(60, 13, 5),
  });
  notify({
    userKey: "buyer",
    type: "payment_success",
    title: "Payment successful",
    message: `Your payment of ৳${orderByKey.o7.amount.toLocaleString("en-US")} for "${listingByKey.monitor.title}" was confirmed. Order #${orderByKey.o7._id.toString().slice(-6).toUpperCase()} is now confirmed.`,
    link: `/dashboard/user/orders/${orderByKey.o7._id}`,
    refId: orderByKey.o7._id,
    read: true,
    at: daysAgo(4, 10, 36),
  });

  // Tanvir (main seller)
  notify({
    userKey: "seller",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.canon.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o1._id,
    read: true,
    at: daysAgo(150, 10, 36),
  });
  notify({
    userKey: "seller",
    type: "new_review",
    title: "New 5-star review",
    message: `Ayesha Siddiqua left a 5-star review for "${listingByKey.canon.title}".`,
    link: "/dashboard/seller",
    refId: reviewDocs[0]._id,
    read: true,
    at: daysAgo(139, 19),
  });
  notify({
    userKey: "seller",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.watch.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o2._id,
    read: true,
    at: daysAgo(124, 10, 36),
  });
  notify({
    userKey: "seller",
    type: "new_review",
    title: "New 4-star review",
    message: `Rafid Hasan left a 4-star review for "${listingByKey.watch.title}".`,
    link: "/dashboard/seller",
    refId: reviewDocs[1]._id,
    read: false,
    at: daysAgo(114, 19),
  });
  notify({
    userKey: "seller",
    type: "listing_approved",
    title: "Listing approved",
    message: `Your listing "${listingByKey.iphone13.title}" is now live on Bechedaw.com.`,
    link: `/listings/${listingByKey.iphone13._id}`,
    refId: listingByKey.iphone13._id,
    read: false,
    at: daysAgo(19, 12, 10),
  });
  notify({
    userKey: "seller",
    type: "listing_rejected",
    title: "Listing needs changes",
    message: `Your listing "${listingByKey.redmi.title}" was not approved. Reason: ${listingByKey.redmi.rejectionReason}`,
    link: `/dashboard/seller/listings/${listingByKey.redmi._id}/edit`,
    refId: listingByKey.redmi._id,
    read: false,
    at: daysAgo(4, 14, 10),
  });
  notify({
    userKey: "seller",
    type: "order_refunded_seller",
    title: "Order refunded",
    message: `Order #${orderByKey.o10._id.toString().slice(-6).toUpperCase()} for "${listingByKey.oneplus.title}" was refunded by an admin. Reason: ${orderByKey.o10.refundReason}`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o10._id,
    read: false,
    at: daysAgo(40, 17, 10),
  });

  // Farzana's Closet (seller 2)
  notify({
    userKey: "seller2",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.nike.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o3._id,
    read: true,
    at: daysAgo(95, 10, 36),
  });
  notify({
    userKey: "seller2",
    type: "new_review",
    title: "New 5-star review",
    message: `Karim Uddin left a 5-star review for "${listingByKey.nike.title}".`,
    link: "/dashboard/seller",
    refId: reviewDocs[2]._id,
    read: true,
    at: daysAgo(85, 19),
  });
  notify({
    userKey: "seller2",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.lamp.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o4._id,
    read: false,
    at: daysAgo(62, 10, 36),
  });
  notify({
    userKey: "seller2",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.books.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o5._id,
    read: true,
    at: daysAgo(38, 10, 36),
  });

  // Sabbir Sports & Music (seller 3)
  notify({
    userKey: "seller3",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.yonex.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o6._id,
    read: true,
    at: daysAgo(17, 10, 36),
  });
  notify({
    userKey: "seller3",
    type: "new_review",
    title: "New 4-star review",
    message: `Karim Uddin left a 4-star review for "${listingByKey.yonex.title}".`,
    link: "/dashboard/seller",
    refId: reviewDocs[3]._id,
    read: false,
    at: daysAgo(8, 19),
  });
  notify({
    userKey: "seller3",
    type: "new_order",
    title: "New order received",
    message: `You received a paid order for "${listingByKey.monitor.title}". Please prepare it for shipping.`,
    link: "/dashboard/seller/sales",
    refId: orderByKey.o7._id,
    read: false,
    at: daysAgo(4, 10, 36),
  });

  // Ayesha
  notify({
    userKey: "ayesha",
    type: "order_shipped",
    title: "Order shipped",
    message: `"${listingByKey.books.title}" has been shipped by the seller. Mark it as delivered once you receive it.`,
    link: `/dashboard/user/orders/${orderByKey.o5._id}`,
    refId: orderByKey.o5._id,
    read: false,
    at: daysAgo(35, 13),
  });
  notify({
    userKey: "ayesha",
    type: "order_refunded_buyer",
    title: "Order refunded",
    message: `Your order for "${listingByKey.oneplus.title}" has been refunded (৳${orderByKey.o10.amount.toLocaleString("en-US")}).`,
    link: `/dashboard/user/orders/${orderByKey.o10._id}`,
    refId: orderByKey.o10._id,
    read: false,
    at: daysAgo(40, 17, 10),
  });

  // Admin
  const nabilaApplication = await applications.findOne({ userId: userIds.nabila });
  notify({
    userKey: "admin",
    type: "seller_application_submitted",
    title: "New seller application",
    message: `${user("nabila").name} applied to become a seller (${nabilaApplication.businessName}).`,
    link: "/dashboard/admin/seller-applications",
    refId: nabilaApplication._id,
    read: false,
    at: daysAgo(2, 15, 5),
  });

  await notifications.insertMany(notificationDocs);

  // ── Contact messages & newsletter subscribers (dev fixtures) ───────────
  await mongoDb.collection("contactMessages").insertMany([
    {
      name: "Shamim Reza",
      email: "shamim.reza@example.com",
      subject: "Question about returning a guitar",
      message:
        "I bought an acoustic guitar last week and it arrived with a loose tuning peg. How do I request a return or refund through Bechedaw?",
      status: "new",
      createdAt: daysAgo(3, 11, 20),
      updatedAt: daysAgo(3, 11, 20),
    },
    {
      name: "Mahmuda Akter",
      email: "mahmuda.akter@example.com",
      subject: "Partnership — campus book fair",
      message:
        "We are organising a book fair at a private university in Dhaka and would love to feature Bechedaw sellers. Who can we talk to about a partnership?",
      status: "new",
      createdAt: daysAgo(6, 15, 5),
      updatedAt: daysAgo(6, 15, 5),
    },
  ]);
  await mongoDb.collection("newsletterSubscribers").insertMany([
    { email: "rifat.ahmed@example.com", createdAt: daysAgo(26, 9, 10) },
    { email: "sumaiya.khan@example.com", createdAt: daysAgo(14, 20, 45) },
    { email: "tanjil.hasan@example.com", createdAt: daysAgo(5, 8, 30) },
  ]);

  return {
    categoryCount: categoryDocs.length,
    listingCount: listingDocs.length,
    approvedCount: listingDocs.filter((doc) => doc.status === "approved").length,
    soldCount: listingDocs.filter((doc) => doc.status === "sold").length,
    pendingCount: listingDocs.filter((doc) => doc.status === "pending").length,
    orderCount: orderDocs.length,
    paymentCount: paymentDocs.length,
    reviewCount: reviewDocs.length,
    applicationCount: 5,
    notificationCount: notificationDocs.length,
  };
}

async function main() {
  const dbName = assertDevOnly();
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const mongoDb = client.db(dbName);

  console.log(`\nSeeding Bechedaw dev data into database "${dbName}"…`);

  // Remove previous seed data. Only this script's @bechedaw.test accounts,
  // their sessions/accounts and the marketplace collections are touched.
  const existingSeedUsers = await mongoDb
    .collection("user")
    .find({ email: { $regex: "@bechedaw\\.test$", $options: "i" } }, { projection: { _id: 1 } })
    .toArray();
  const existingIds = existingSeedUsers.map((doc) => doc._id);

  if (existingIds.length > 0) {
    await mongoDb.collection("session").deleteMany({ userId: { $in: existingIds } });
    await mongoDb.collection("account").deleteMany({ userId: { $in: existingIds } });
    await mongoDb.collection("user").deleteMany({ _id: { $in: existingIds } });
  }

  await Promise.all(
    [
      "categories",
      "listings",
      "orders",
      "payments",
      "reviews",
      "sellerApplications",
      "notifications",
      "contactMessages",
      "newsletterSubscribers",
    ].map((name) => mongoDb.collection(name).deleteMany({})),
  );

  const userIds = await createSeedUsers(mongoDb);
  const summary = await seedMarketplace(mongoDb, userIds);
  await client.close();

  console.log(`\nSeed complete:`);
  console.log(`  Users:                ${BASE_USERS.length}`);
  console.log(`  Categories:           ${summary.categoryCount}`);
  console.log(
    `  Listings:             ${summary.listingCount} (${summary.approvedCount} approved, ${summary.soldCount} sold, ${summary.pendingCount} pending, 1 rejected)`,
  );
  console.log(`  Orders:               ${summary.orderCount}`);
  console.log(`  Payment records:      ${summary.paymentCount}`);
  console.log(`  Reviews:              ${summary.reviewCount}`);
  console.log(`  Seller applications:  ${summary.applicationCount}`);
  console.log(`  Notifications:        ${summary.notificationCount}`);

  console.log(`\nDevelopment login credentials (web/.env → http://localhost:3000/login):`);
  console.log(`  Admin          admin@bechedaw.test        AdminPass123`);
  console.log(`  Buyer          buyer@bechedaw.test        BuyerPass123`);
  console.log(`  Seller         seller@bechedaw.test       SellerPass123   (approved · Tanvir Tech Bazar)`);
  console.log(`  Seller 2       farzana@bechedaw.test      SellerPass123   (approved · Farzana's Closet)`);
  console.log(`  Seller 3       sabbir@bechedaw.test       SellerPass123   (approved · Sabbir Sports & Music)`);
  console.log(`  Extra buyers   ayesha@bechedaw.test       BuyerPass123`);
  console.log(`                 karim@bechedaw.test        BuyerPass123`);
  console.log(`  Pending seller mim.seller@bechedaw.test   SellerPass123   (awaiting admin approval)`);
  console.log(`  Buyer w/ app   nabila@bechedaw.test       BuyerPass123    (pending seller application)`);
  console.log(`  Rejected buyer imran@bechedaw.test        BuyerPass123    (rejected seller application)`);
  console.log(`\nStripe and Gemini are NOT required for seeding or browsing — payments and AI answers fall back gracefully.\n`);
  process.exit(0);
}

main().catch((error) => {
  console.error("\nSeed failed:", error?.message || error);
  // Exit hard: BetterAuth keeps its own MongoDB connection open.
  process.exit(1);
});
