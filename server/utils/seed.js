import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Address from '../models/Address.js';
import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import Wishlist from '../models/Wishlist.js';

async function runSeed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Address.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({})
  ]);

  const [adminHash, customerHash] = await Promise.all([
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Customer@123', 10)
  ]);

  const [adminUser, customerUser, mayaUser] = await User.insertMany([
    {
      name: 'Elena Vance',
      email: 'admin@cedarandclay.com',
      passwordHash: adminHash,
      role: 'admin',
      phone: '+91 98201 44510'
    },
    {
      name: 'Daniel Brooks',
      email: 'customer@cedarandclay.com',
      passwordHash: customerHash,
      role: 'customer',
      phone: '+91 98450 21934'
    },
    {
      name: 'Maya Lin',
      email: 'maya@cedarandclay.com',
      passwordHash: customerHash,
      role: 'customer',
      phone: '+91 98112 77320'
    }
  ]);

  await Address.insertMany([
    {
      userId: customerUser._id,
      label: 'Home',
      fullName: 'Daniel Brooks',
      phone: '+91 98450 21934',
      street: '142 12th Main Rd, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
      isDefault: true
    },
    {
      userId: customerUser._id,
      label: 'Studio',
      fullName: 'Daniel Brooks',
      phone: '+91 98450 21934',
      street: '28 80 Feet Rd, Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560034',
      country: 'India',
      isDefault: false
    }
  ]);

  const categories = await Category.insertMany([
    {
      name: 'Tableware & Mugs',
      slug: 'tableware-mugs',
      description: 'Wheel-thrown stoneware mugs, serving bowls, and espresso cups.',
      image: '/images/stoneware-mug.jpg'
    },
    {
      name: 'Coffee & Tea',
      slug: 'coffee-tea',
      description: 'Handcrafted clay teapots, chawan bowls, and daily brewing vessels.',
      image: '/images/clay-teapot.jpg'
    },
    {
      name: 'Home Textiles',
      slug: 'home-textiles',
      description: 'Unbleached flax runners and washed table linens.',
      image: '/images/linen-runner.jpg'
    },
    {
      name: 'Wood & Brass',
      slug: 'wood-brass',
      description: 'Warm timber desk organizers, brass vessels, and architectural lighting.',
      image: '/images/brass-caddy.jpg'
    },
    {
      name: 'Botanical & Decor',
      slug: 'botanical-decor',
      description: 'Breathable terracotta planters and pure beeswax candles.',
      image: '/images/clay-planter.jpg'
    }
  ]);

  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const products = await Product.insertMany([
    {
      name: 'Speckled Stoneware Mug',
      slug: 'speckled-stoneware-mug',
      sku: 'CC-MUG-01',
      description:
        'Thrown from iron-rich stoneware clay with a comfortable pulled handle and satin glaze that retains warmth through slow mornings.',
      materialsAndCare: 'High-fired stoneware. Dishwasher and microwave safe.',
      price: 890,
      compareAtPrice: 1150,
      images: ['/images/stoneware-mug.jpg', '/images/studio-mugs.jpg'],
      categoryId: catBySlug['tableware-mugs'],
      stock: 24,
      variants: [
        { name: 'Glaze', options: ['Ochre & Slate', 'Speckled Ash', 'Midnight Dip'] },
        { name: 'Size', options: ['10 oz', '14 oz'] }
      ],
      featured: true,
      status: 'active',
      averageRating: 4.8,
      reviewCount: 2
    },
    {
      name: 'Matte Cream Espresso Cups (Pair)',
      slug: 'matte-cream-espresso-cups',
      sku: 'CC-MUG-02',
      description:
        'Thick-walled demitasse pair finished in a silky raw-oat glaze, shaped to cradle espresso or filter coffee cleanly.',
      materialsAndCare: 'Stoneware clay with food-safe matte glaze. Hand wash recommended.',
      price: 1250,
      compareAtPrice: null,
      images: ['/images/espresso-cups.jpg', '/images/stoneware-mug.jpg'],
      categoryId: catBySlug['tableware-mugs'],
      stock: 16,
      variants: [{ name: 'Finish', options: ['Chalk Matte', 'Warm Oat'] }],
      featured: true,
      status: 'active',
      averageRating: 5.0,
      reviewCount: 1
    },
    {
      name: 'Speckled Serving Bowl & Tray Set',
      slug: 'speckled-serving-bowl-set',
      sku: 'CC-TBL-03',
      description:
        'Nested handmade stoneware serving bowls paired with an oiled hardwood platter for shared meals and family-style spreads.',
      materialsAndCare: 'Stoneware bowls are dishwasher safe; wipe wood tray with damp cloth.',
      price: 2490,
      compareAtPrice: 2950,
      images: ['/images/hero-studio.jpg', '/images/espresso-cups.jpg'],
      categoryId: catBySlug['tableware-mugs'],
      stock: 9,
      variants: [{ name: 'Set Size', options: ['2 Bowls + Tray', '4 Bowls + Tray'] }],
      featured: true,
      status: 'active',
      averageRating: 4.5,
      reviewCount: 1
    },
    {
      name: 'Red Clay Artisan Teapot',
      slug: 'red-clay-artisan-teapot',
      sku: 'CC-TEA-04',
      description:
        'Unglazed red clay teapot crafted for loose-leaf oolong and roasted teas. Retains subtle mineral warmth with every steep.',
      materialsAndCare: 'Rinse with warm water only; avoid scented soaps.',
      price: 2150,
      compareAtPrice: null,
      images: ['/images/clay-teapot.jpg'],
      categoryId: catBySlug['coffee-tea'],
      stock: 4,
      variants: [{ name: 'Capacity', options: ['350 ml', '500 ml'] }],
      featured: true,
      status: 'active',
      averageRating: 5.0,
      reviewCount: 1
    },
    {
      name: 'Glazed Matcha Chawan Bowl',
      slug: 'glazed-matcha-chawan-bowl',
      sku: 'CC-TEA-05',
      description:
        'Deep ceremonial tea bowl with brushed gold and silver botanical detailing on dark glazed porcelain.',
      materialsAndCare: 'Hand wash gently with warm water and soft sponge.',
      price: 1690,
      compareAtPrice: null,
      images: ['/images/matcha-bowl.jpg'],
      categoryId: catBySlug['coffee-tea'],
      stock: 3,
      variants: [{ name: 'Edition', options: ['Midnight Gold', 'Autumn Reed'] }],
      featured: true,
      status: 'active',
      averageRating: 5.0,
      reviewCount: 1
    },
    {
      name: 'Raw Flax Woven Table Runner',
      slug: 'raw-flax-woven-table-runner',
      sku: 'CC-TEX-06',
      description:
        'Heavyweight unbleached linen runner woven on traditional looms with soft selvedge edges that drape naturally across timber tables.',
      materialsAndCare: '100% pure flax linen. Machine wash cold, line dry.',
      price: 1450,
      compareAtPrice: 1790,
      images: ['/images/linen-runner.jpg', '/images/hero-studio.jpg'],
      categoryId: catBySlug['home-textiles'],
      stock: 19,
      variants: [{ name: 'Length', options: ['72 inch', '90 inch'] }],
      featured: false,
      status: 'active',
      averageRating: 4.0,
      reviewCount: 1
    },
    {
      name: 'Timber & Brass Desk Caddy',
      slug: 'timber-brass-desk-caddy',
      sku: 'CC-WOD-07',
      description:
        'Divided solid hardwood organizer paired with lidded spun-brass canisters for studio tools, tea tins, or stationery.',
      materialsAndCare: 'Oiled hardwood and solid brass. Buff with dry cotton cloth.',
      price: 2790,
      compareAtPrice: null,
      images: ['/images/brass-caddy.jpg'],
      categoryId: catBySlug['wood-brass'],
      stock: 5,
      variants: [{ name: 'Finish', options: ['Aged Walnut & Brass', 'Smoked Teak'] }],
      featured: true,
      status: 'active',
      averageRating: 0,
      reviewCount: 0
    },
    {
      name: 'Brushed Dome Arc Floor Lamp',
      slug: 'brushed-dome-arc-lamp',
      sku: 'CC-WOD-08',
      description:
        'Sweeping brushed-metal arc lamp with perforated dome diffuser that casts gentle downward reading light over dining tables and reading chairs.',
      materialsAndCare: 'Brushed steel stem, aluminum shade. Standard warm LED bulb included.',
      price: 5490,
      compareAtPrice: 6290,
      images: ['/images/arc-lamp.jpg'],
      categoryId: catBySlug['wood-brass'],
      stock: 7,
      variants: [{ name: 'Height', options: ['74 inch', '82 inch'] }],
      featured: true,
      status: 'active',
      averageRating: 0,
      reviewCount: 0
    },
    {
      name: 'Fluted Terracotta Planter',
      slug: 'fluted-terracotta-planter',
      sku: 'CC-DEC-09',
      description:
        'Breathable raw terracotta vessel with a crisp rolled rim and integrated drainage hole for indoor herbs and succulents.',
      materialsAndCare: 'Natural porous clay. Wipe exterior dry after watering.',
      price: 990,
      compareAtPrice: null,
      images: ['/images/clay-planter.jpg'],
      categoryId: catBySlug['botanical-decor'],
      stock: 14,
      variants: [{ name: 'Diameter', options: ['6 inch', '8 inch', '10 inch'] }],
      featured: false,
      status: 'active',
      averageRating: 0,
      reviewCount: 0
    },
    {
      name: 'Pure Honey Beeswax Pillar Candle',
      slug: 'pure-honey-beeswax-candle',
      sku: 'CC-DEC-10',
      description:
        'Hand-poured unfiltered apiary beeswax pillar with cotton braided wick, offering a clean honey-tinted flame for up to 45 hours.',
      materialsAndCare: '100% pure beeswax. Trim wick to 1/4 inch before lighting.',
      price: 650,
      compareAtPrice: null,
      images: ['/images/beeswax-candle.jpg'],
      categoryId: catBySlug['botanical-decor'],
      stock: 28,
      variants: [{ name: 'Height', options: ['4 inch', '6 inch'] }],
      featured: true,
      status: 'active',
      averageRating: 0,
      reviewCount: 0
    },
    {
      name: 'Workshop Mug Collector Set (4)',
      slug: 'workshop-mug-collector-set',
      sku: 'CC-MUG-11',
      description:
        'Curated set of four studio-glazed stoneware mugs in complementary earth, moss, and slate tones.',
      materialsAndCare: 'High-fired stoneware. Dishwasher safe.',
      price: 3190,
      compareAtPrice: 3690,
      images: ['/images/studio-mugs.jpg', '/images/stoneware-mug.jpg'],
      categoryId: catBySlug['tableware-mugs'],
      stock: 11,
      variants: [{ name: 'Palette', options: ['Earth & Moss', 'Coastal Slate'] }],
      featured: false,
      status: 'active',
      averageRating: 0,
      reviewCount: 0
    }
  ]);

  const prodBySku = Object.fromEntries(products.map((p) => [p.sku, p]));

  await Review.insertMany([
    {
      userId: customerUser._id,
      productId: prodBySku['CC-MUG-01']._id,
      rating: 5,
      title: 'Balanced weight and glaze',
      comment: 'Holds heat remarkably well and the speckled rim feels smooth against the lip.'
    },
    {
      userId: mayaUser._id,
      productId: prodBySku['CC-MUG-01']._id,
      rating: 5,
      title: 'Favorite morning mug',
      comment: 'Got the 14 oz size in Ochre & Slate. Looks even better in daylight.'
    },
    {
      userId: mayaUser._id,
      productId: prodBySku['CC-MUG-02']._id,
      rating: 5,
      title: 'Ideal filter coffee cup',
      comment: 'Thick ceramic keeps espresso hot without burning fingers.'
    },
    {
      userId: customerUser._id,
      productId: prodBySku['CC-TBL-03']._id,
      rating: 4,
      title: 'Great hosting set',
      comment: 'Lovely tactile speckles on the glaze and the wood tray finishes the table.'
    },
    {
      userId: mayaUser._id,
      productId: prodBySku['CC-TEA-04']._id,
      rating: 5,
      title: 'Clean pour, zero drips',
      comment: 'The spout cuts off cleanly and the lid sits snugly without rattling.'
    },
    {
      userId: customerUser._id,
      productId: prodBySku['CC-TEA-05']._id,
      rating: 5,
      title: 'Heirloom quality chawan',
      comment: 'Plenty of room for whisking matcha and the glaze reflection is stunning.'
    },
    {
      userId: mayaUser._id,
      productId: prodBySku['CC-TEX-06']._id,
      rating: 4,
      title: 'Rich natural texture',
      comment: 'Crisp heavy flax weave that softens noticeably after the first cold wash.'
    }
  ]);

  await Wishlist.create({
    userId: customerUser._id,
    productIds: [prodBySku['CC-TEA-04']._id, prodBySku['CC-WOD-07']._id]
  });

  await Order.insertMany([
    {
      orderRef: 'CC-2026-10418',
      userId: customerUser._id,
      addressSnapshot: {
        label: 'Home',
        fullName: 'Daniel Brooks',
        phone: '+91 98450 21934',
        street: '142 12th Main Rd, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        country: 'India'
      },
      itemsSnapshot: [
        {
          productId: prodBySku['CC-MUG-01']._id,
          name: prodBySku['CC-MUG-01'].name,
          slug: prodBySku['CC-MUG-01'].slug,
          image: prodBySku['CC-MUG-01'].images[0],
          price: 890,
          quantity: 2,
          selectedVariant: 'Glaze: Ochre & Slate / Size: 14 oz'
        },
        {
          productId: prodBySku['CC-DEC-10']._id,
          name: prodBySku['CC-DEC-10'].name,
          slug: prodBySku['CC-DEC-10'].slug,
          image: prodBySku['CC-DEC-10'].images[0],
          price: 650,
          quantity: 1,
          selectedVariant: 'Height: 6 inch'
        }
      ],
      totals: { subtotal: 2430, shipping: 0, tax: 121.5, total: 2551.5 },
      paymentMethod: 'mock_card',
      paymentStatus: 'Paid (Test Mode)',
      paymentNote: 'Simulated checkout transaction',
      orderStatus: 'Delivered',
      statusHistory: [
        { status: 'Placed', note: 'Order received', updatedAt: new Date(Date.now() - 86400000 * 6) },
        { status: 'Confirmed', note: 'Packed at Jaipur workshop', updatedAt: new Date(Date.now() - 86400000 * 5) },
        { status: 'Shipped', note: 'Dispatched via ground parcel', updatedAt: new Date(Date.now() - 86400000 * 3) },
        { status: 'Delivered', note: 'Delivered to recipient', updatedAt: new Date(Date.now() - 86400000 * 1) }
      ]
    },
    {
      orderRef: 'CC-2026-10452',
      userId: customerUser._id,
      addressSnapshot: {
        label: 'Studio',
        fullName: 'Daniel Brooks',
        phone: '+91 98450 21934',
        street: '28 80 Feet Rd, Koramangala',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560034',
        country: 'India'
      },
      itemsSnapshot: [
        {
          productId: prodBySku['CC-TBL-03']._id,
          name: prodBySku['CC-TBL-03'].name,
          slug: prodBySku['CC-TBL-03'].slug,
          image: prodBySku['CC-TBL-03'].images[0],
          price: 2490,
          quantity: 1,
          selectedVariant: 'Set Size: 2 Bowls + Tray'
        }
      ],
      totals: { subtotal: 2490, shipping: 0, tax: 124.5, total: 2614.5 },
      paymentMethod: 'mock_upi',
      paymentStatus: 'Paid (Test Mode)',
      paymentNote: 'Simulated UPI transaction',
      orderStatus: 'Shipped',
      statusHistory: [
        { status: 'Placed', note: 'Order received', updatedAt: new Date(Date.now() - 86400000 * 2) },
        { status: 'Confirmed', note: 'Verified inventory', updatedAt: new Date(Date.now() - 86400000 * 1) },
        { status: 'Shipped', note: 'Handed to courier', updatedAt: new Date() }
      ]
    },
    {
      orderRef: 'CC-2026-10489',
      userId: mayaUser._id,
      addressSnapshot: {
        label: 'Home',
        fullName: 'Maya Lin',
        phone: '+91 98112 77320',
        street: '19 Pali Hill Rd, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India'
      },
      itemsSnapshot: [
        {
          productId: prodBySku['CC-TEA-05']._id,
          name: prodBySku['CC-TEA-05'].name,
          slug: prodBySku['CC-TEA-05'].slug,
          image: prodBySku['CC-TEA-05'].images[0],
          price: 1690,
          quantity: 1,
          selectedVariant: 'Edition: Midnight Gold'
        }
      ],
      totals: { subtotal: 1690, shipping: 120, tax: 84.5, total: 1894.5 },
      paymentMethod: 'mock_card',
      paymentStatus: 'Paid (Test Mode)',
      paymentNote: 'Simulated checkout transaction',
      orderStatus: 'Placed',
      statusHistory: [{ status: 'Placed', note: 'Awaiting studio confirmation', updatedAt: new Date() }]
    }
  ]);

  console.log('Database seeded cleanly for Cedar & Clay.');
  console.log('Admin login: admin@cedarandclay.com / Admin@123');
  console.log('Customer login: customer@cedarandclay.com / Customer@123');
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
