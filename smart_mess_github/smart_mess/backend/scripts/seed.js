/**
 * seed.js — Smart Mess Management System
 * Large AI-generated seed for development / demo purposes.
 *
 * Usage:
 *   node backend/scripts/seed.js              # seed everything
 *   node backend/scripts/seed.js --wipe       # wipe all collections first
 *   node backend/scripts/seed.js --wipe --only users,dishes
 *
 * Requirements:
 *   npm install (backend deps already installed)
 *   MONGO_URI set in backend/.env or as env var
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const bcrypt    = require('bcryptjs');
const { User, Dish, Menu, QrScan, Rating, Poll, PollVote, computeClosesAt } = require('../src/models');

// ─── CLI flags ────────────────────────────────────────────────────────────────

const args     = process.argv.slice(2);
const WIPE     = args.includes('--wipe');
const onlyIdx  = args.indexOf('--only');
const ONLY     = onlyIdx !== -1 ? args[onlyIdx + 1].split(',') : null;
const only     = (name) => !ONLY || ONLY.includes(name);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const rand  = (arr)            => arr[Math.floor(Math.random() * arr.length)];
const pick  = (arr, n)         => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
const range = (n)              => Array.from({ length: n }, (_, i) => i);
const clamp = (v, lo, hi)      => Math.max(lo, Math.min(hi, v));
const daysAgo = (n)            => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(0,0,0,0); return d; };
const daysFromNow = (n)        => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(0,0,0,0); return d; };
const addHours = (d, h)        => new Date(d.getTime() + h * 3_600_000);
const addMins  = (d, m)        => new Date(d.getTime() + m * 60_000);
const MEAL_TYPES               = ['breakfast', 'lunch', 'snacks', 'dinner'];

// IST offset so scan times look realistic
const IST_OFFSET_MS = 5.5 * 3_600_000;

function yyyymmdd(date) {
  return date.toISOString().split('T')[0];
}

// ─── 1. USERS ─────────────────────────────────────────────────────────────────

const RAW_STUDENTS = [
  { username: 'aarav.sharma',   name: 'Aarav Sharma',      email: 'aarav.sharma@college.edu' },
  { username: 'ananya.iyer',    name: 'Ananya Iyer',        email: 'ananya.iyer@college.edu' },
  { username: 'arjun.mehta',    name: 'Arjun Mehta',        email: 'arjun.mehta@college.edu' },
  { username: 'bhavya.nair',    name: 'Bhavya Nair',        email: 'bhavya.nair@college.edu' },
  { username: 'chetan.patel',   name: 'Chetan Patel',       email: 'chetan.patel@college.edu' },
  { username: 'deepika.reddy',  name: 'Deepika Reddy',      email: 'deepika.reddy@college.edu' },
  { username: 'divya.krishna',  name: 'Divya Krishna',      email: 'divya.krishna@college.edu' },
  { username: 'farhan.sheikh',  name: 'Farhan Sheikh',      email: 'farhan.sheikh@college.edu' },
  { username: 'gaurav.gupta',   name: 'Gaurav Gupta',       email: 'gaurav.gupta@college.edu' },
  { username: 'harini.pillai',  name: 'Harini Pillai',      email: 'harini.pillai@college.edu' },
  { username: 'ishaan.bose',    name: 'Ishaan Bose',        email: 'ishaan.bose@college.edu' },
  { username: 'jaya.venkat',    name: 'Jaya Venkatesh',     email: 'jaya.venkat@college.edu' },
  { username: 'kabir.malhotra', name: 'Kabir Malhotra',     email: 'kabir.malhotra@college.edu' },
  { username: 'kavya.sundaram', name: 'Kavya Sundaram',     email: 'kavya.sundaram@college.edu' },
  { username: 'lakshmi.rao',    name: 'Lakshmi Rao',        email: 'lakshmi.rao@college.edu' },
  { username: 'manav.sinha',    name: 'Manav Sinha',        email: 'manav.sinha@college.edu' },
  { username: 'meera.joshi',    name: 'Meera Joshi',        email: 'meera.joshi@college.edu' },
  { username: 'nikhil.chandra', name: 'Nikhil Chandra',     email: 'nikhil.chandra@college.edu' },
  { username: 'nisha.thomas',   name: 'Nisha Thomas',       email: 'nisha.thomas@college.edu' },
  { username: 'om.trivedi',     name: 'Om Trivedi',         email: 'om.trivedi@college.edu' },
  { username: 'pooja.desai',    name: 'Pooja Desai',        email: 'pooja.desai@college.edu' },
  { username: 'pranav.kaur',    name: 'Pranav Kaur',        email: 'pranav.kaur@college.edu' },
  { username: 'priya.nambiar',  name: 'Priya Nambiar',      email: 'priya.nambiar@college.edu' },
  { username: 'rahul.verma',    name: 'Rahul Verma',        email: 'rahul.verma@college.edu' },
  { username: 'riya.saxena',    name: 'Riya Saxena',        email: 'riya.saxena@college.edu' },
  { username: 'rohan.agarwal',  name: 'Rohan Agarwal',      email: 'rohan.agarwal@college.edu' },
  { username: 'sakshi.chopra',  name: 'Sakshi Chopra',      email: 'sakshi.chopra@college.edu' },
  { username: 'sameer.khan',    name: 'Sameer Khan',        email: 'sameer.khan@college.edu' },
  { username: 'shruti.hegde',   name: 'Shruti Hegde',       email: 'shruti.hegde@college.edu' },
  { username: 'siddharth.das',  name: 'Siddharth Das',      email: 'siddharth.das@college.edu' },
  { username: 'sneha.menon',    name: 'Sneha Menon',        email: 'sneha.menon@college.edu' },
  { username: 'tanvi.rawat',    name: 'Tanvi Rawat',        email: 'tanvi.rawat@college.edu' },
  { username: 'tejas.kulkarni', name: 'Tejas Kulkarni',     email: 'tejas.kulkarni@college.edu' },
  { username: 'tushar.pandey',  name: 'Tushar Pandey',      email: 'tushar.pandey@college.edu' },
  { username: 'urvashi.singh',  name: 'Urvashi Singh',      email: 'urvashi.singh@college.edu' },
  { username: 'varun.naik',     name: 'Varun Naik',         email: 'varun.naik@college.edu' },
  { username: 'vidya.mishra',   name: 'Vidya Mishra',       email: 'vidya.mishra@college.edu' },
  { username: 'vikram.shetty',  name: 'Vikram Shetty',      email: 'vikram.shetty@college.edu' },
  { username: 'yash.kapoor',    name: 'Yash Kapoor',        email: 'yash.kapoor@college.edu' },
  { username: 'zara.qureshi',   name: 'Zara Qureshi',       email: 'zara.qureshi@college.edu' },
  // Inactive students
  { username: 'ex.student1',    name: 'Ex Student One',     email: 'ex1@college.edu', isActive: false },
  { username: 'ex.student2',    name: 'Ex Student Two',     email: 'ex2@college.edu', isActive: false },
];

const RAW_STAFF = [
  { username: 'ravi.kumar',    name: 'Ravi Kumar',      email: 'ravi.kumar@mess.edu',    role: 'staff' },
  { username: 'sunita.devi',   name: 'Sunita Devi',     email: 'sunita.devi@mess.edu',   role: 'staff' },
  { username: 'mohan.lal',     name: 'Mohan Lal',       email: 'mohan.lal@mess.edu',     role: 'staff' },
  { username: 'geeta.sharma',  name: 'Geeta Sharma',    email: 'geeta.sharma@mess.edu',  role: 'staff' },
];

const RAW_ADMINS = [
  { username: 'admin',         name: 'Head Admin',      email: 'admin@mess.edu',         role: 'admin' },
  { username: 'deputy.admin',  name: 'Deputy Admin',    email: 'deputy@mess.edu',        role: 'admin' },
];

// ─── 2. DISHES ────────────────────────────────────────────────────────────────

const RAW_DISHES = [
  // ── Breakfast ──
  { name: 'Idli Sambar',             category: 'breakfast', isVeg: true,  caloriesPerServing: 180, description: 'Soft steamed rice cakes served with lentil sambar and chutneys.', allergens: ['gluten'] },
  { name: 'Masala Dosa',             category: 'breakfast', isVeg: true,  caloriesPerServing: 260, description: 'Crispy rice crepe stuffed with spiced potato filling.', allergens: ['gluten'] },
  { name: 'Poha',                    category: 'breakfast', isVeg: true,  caloriesPerServing: 190, description: 'Flattened rice tempered with mustard, curry leaves and turmeric.', allergens: [] },
  { name: 'Upma',                    category: 'breakfast', isVeg: true,  caloriesPerServing: 220, description: 'Semolina porridge cooked with vegetables and spices.', allergens: ['gluten'] },
  { name: 'Bread Toast & Butter',    category: 'breakfast', isVeg: true,  caloriesPerServing: 230, description: 'White bread toast served with butter and jam.', allergens: ['gluten', 'dairy'] },
  { name: 'Pesarattu',               category: 'breakfast', isVeg: true,  caloriesPerServing: 200, description: 'Green moong crepe served with ginger chutney.', allergens: [] },
  { name: 'Puri Bhaji',              category: 'breakfast', isVeg: true,  caloriesPerServing: 380, description: 'Deep-fried wheat puris with spiced potato bhaji.', allergens: ['gluten'] },
  { name: 'Vegetable Uttapam',       category: 'breakfast', isVeg: true,  caloriesPerServing: 210, description: 'Thick rice pancake topped with onion, tomato, and capsicum.', allergens: ['gluten'] },
  { name: 'Aloo Paratha',            category: 'breakfast', isVeg: true,  caloriesPerServing: 340, description: 'Whole wheat flatbread stuffed with spiced potato.', allergens: ['gluten', 'dairy'] },
  { name: 'Cornflakes with Milk',    category: 'breakfast', isVeg: true,  caloriesPerServing: 200, description: 'Classic cornflakes served with chilled milk and sugar.', allergens: ['dairy'] },

  // ── Main ──
  { name: 'Dal Tadka',               category: 'main', isVeg: true,  caloriesPerServing: 220, description: 'Yellow lentils tempered with ghee, cumin, and dry red chilli.', allergens: ['dairy'] },
  { name: 'Paneer Butter Masala',    category: 'main', isVeg: true,  caloriesPerServing: 420, description: 'Cottage cheese cubes in rich tomato-cashew gravy.', allergens: ['dairy', 'nuts'] },
  { name: 'Chole Masala',            category: 'main', isVeg: true,  caloriesPerServing: 300, description: 'Spiced chickpea curry slow-cooked with onion-tomato masala.', allergens: [] },
  { name: 'Mixed Vegetable Curry',   category: 'main', isVeg: true,  caloriesPerServing: 180, description: 'Seasonal vegetables cooked in onion-tomato gravy.', allergens: [] },
  { name: 'Egg Curry',               category: 'main', isVeg: false, caloriesPerServing: 310, description: 'Hard-boiled eggs simmered in spiced onion-tomato masala.', allergens: ['eggs'] },
  { name: 'Chicken Curry',           category: 'main', isVeg: false, caloriesPerServing: 380, description: 'Bone-in chicken pieces cooked in aromatic masala gravy.', allergens: [] },
  { name: 'Mutton Rogan Josh',       category: 'main', isVeg: false, caloriesPerServing: 460, description: 'Slow-cooked mutton in Kashmiri-style spiced yoghurt gravy.', allergens: ['dairy'] },
  { name: 'Fish Curry',              category: 'main', isVeg: false, caloriesPerServing: 290, description: 'Coastal-style fish curry cooked with coconut and tamarind.', allergens: ['fish'] },
  { name: 'Rajma Masala',            category: 'main', isVeg: true,  caloriesPerServing: 270, description: 'Kidney beans cooked in tangy tomato gravy.', allergens: [] },
  { name: 'Palak Paneer',            category: 'main', isVeg: true,  caloriesPerServing: 330, description: 'Cottage cheese cubes in creamy spinach gravy.', allergens: ['dairy'] },
  { name: 'Chicken Biryani',         category: 'main', isVeg: false, caloriesPerServing: 620, description: 'Long-grain basmati rice layered with marinated chicken.', allergens: ['dairy'] },
  { name: 'Veg Biryani',             category: 'main', isVeg: true,  caloriesPerServing: 490, description: 'Fragrant basmati rice cooked with mixed vegetables and whole spices.', allergens: ['dairy'] },
  { name: 'Dal Makhani',             category: 'main', isVeg: true,  caloriesPerServing: 360, description: 'Overnight-cooked black lentils in buttery tomato sauce.', allergens: ['dairy'] },
  { name: 'Kadhi Pakora',            category: 'main', isVeg: true,  caloriesPerServing: 310, description: 'Yoghurt-besan kadhi with fried onion fritters.', allergens: ['dairy', 'gluten'] },
  { name: 'Sambar Rice',             category: 'main', isVeg: true,  caloriesPerServing: 350, description: 'Rice mixed with tangy lentil sambar and tempered oil.', allergens: [] },
  { name: 'Egg Bhurji',              category: 'main', isVeg: false, caloriesPerServing: 270, description: 'Scrambled eggs spiced with green chilli, onion and coriander.', allergens: ['eggs', 'dairy'] },
  { name: 'Chicken Keema',           category: 'main', isVeg: false, caloriesPerServing: 350, description: 'Minced chicken cooked with peas and aromatic spices.', allergens: [] },
  { name: 'Bhindi Masala',           category: 'main', isVeg: true,  caloriesPerServing: 160, description: 'Stir-fried okra with onion, tomato and spices.', allergens: [] },

  // ── Side ──
  { name: 'Steamed Rice',            category: 'side', isVeg: true,  caloriesPerServing: 200, description: 'Plain steamed basmati rice.', allergens: [] },
  { name: 'Jeera Rice',              category: 'side', isVeg: true,  caloriesPerServing: 230, description: 'Cumin-tempered basmati rice.', allergens: ['dairy'] },
  { name: 'Chapati',                 category: 'side', isVeg: true,  caloriesPerServing: 100, description: 'Soft whole wheat flatbread.', allergens: ['gluten'] },
  { name: 'Naan',                    category: 'side', isVeg: true,  caloriesPerServing: 160, description: 'Leavened tandoor-baked flatbread.', allergens: ['gluten', 'dairy'] },
  { name: 'Raita',                   category: 'side', isVeg: true,  caloriesPerServing: 80,  description: 'Whipped yoghurt with cucumber and spices.', allergens: ['dairy'] },
  { name: 'Papad',                   category: 'side', isVeg: true,  caloriesPerServing: 60,  description: 'Crispy lentil wafer.', allergens: [] },
  { name: 'Pickle',                  category: 'side', isVeg: true,  caloriesPerServing: 20,  description: 'Mixed vegetable pickle.', allergens: [] },
  { name: 'Salad',                   category: 'side', isVeg: true,  caloriesPerServing: 50,  description: 'Fresh cucumber, tomato, onion and lemon.', allergens: [] },
  { name: 'Curd',                    category: 'side', isVeg: true,  caloriesPerServing: 90,  description: 'Fresh plain curd / dahi.', allergens: ['dairy'] },
  { name: 'Buttermilk',              category: 'side', isVeg: true,  caloriesPerServing: 45,  description: 'Chilled spiced buttermilk (chaas).', allergens: ['dairy'] },

  // ── Snack ──
  { name: 'Samosa',                  category: 'snack', isVeg: true,  caloriesPerServing: 280, description: 'Crispy fried pastry stuffed with spiced potato and peas.', allergens: ['gluten'] },
  { name: 'Vada',                    category: 'snack', isVeg: true,  caloriesPerServing: 240, description: 'Deep-fried lentil fritter served with green chutney.', allergens: [] },
  { name: 'Bread Pakora',            category: 'snack', isVeg: true,  caloriesPerServing: 300, description: 'Bread slices dipped in spiced gram flour batter and fried.', allergens: ['gluten'] },
  { name: 'Pav Bhaji',               category: 'snack', isVeg: true,  caloriesPerServing: 420, description: 'Spiced mashed vegetable bhaji with buttered pav.', allergens: ['gluten', 'dairy'] },
  { name: 'Maggi Noodles',           category: 'snack', isVeg: true,  caloriesPerServing: 350, description: 'Classic instant noodles cooked with masala and vegetables.', allergens: ['gluten'] },
  { name: 'Bhel Puri',               category: 'snack', isVeg: true,  caloriesPerServing: 200, description: 'Puffed rice chaat with sev, chutney, and onion.', allergens: ['gluten'] },
  { name: 'Egg Roll',                category: 'snack', isVeg: false, caloriesPerServing: 380, description: 'Fried egg wrapped in a flaky paratha with veggies.', allergens: ['eggs', 'gluten'] },
  { name: 'Chicken Shawarma',        category: 'snack', isVeg: false, caloriesPerServing: 460, description: 'Marinated chicken wrap with garlic sauce and salad.', allergens: ['gluten', 'dairy'] },
  { name: 'Aloo Tikki',              category: 'snack', isVeg: true,  caloriesPerServing: 260, description: 'Pan-fried spiced potato patties served with tamarind chutney.', allergens: [] },
  { name: 'Matar Kulcha',            category: 'snack', isVeg: true,  caloriesPerServing: 390, description: 'Spiced white pea curry served with leavened kulcha bread.', allergens: ['gluten'] },

  // ── Dessert ──
  { name: 'Kheer',                   category: 'dessert', isVeg: true,  caloriesPerServing: 280, description: 'Creamy rice pudding with cardamom and saffron.', allergens: ['dairy', 'nuts'] },
  { name: 'Gulab Jamun',             category: 'dessert', isVeg: true,  caloriesPerServing: 340, description: 'Soft milk-solid dumplings soaked in rose sugar syrup.', allergens: ['dairy', 'gluten'] },
  { name: 'Halwa',                   category: 'dessert', isVeg: true,  caloriesPerServing: 380, description: 'Semolina dessert slow-cooked in ghee with dry fruits.', allergens: ['dairy', 'gluten', 'nuts'] },
  { name: 'Rasgulla',                category: 'dessert', isVeg: true,  caloriesPerServing: 190, description: 'Spongy cottage cheese balls in light sugar syrup.', allergens: ['dairy'] },
  { name: 'Ice Cream',               category: 'dessert', isVeg: true,  caloriesPerServing: 220, description: 'Served in vanilla, chocolate, or strawberry.', allergens: ['dairy'] },
  { name: 'Gajar Ka Halwa',          category: 'dessert', isVeg: true,  caloriesPerServing: 320, description: 'Slow-cooked carrot pudding with ghee, khoya, and cardamom.', allergens: ['dairy', 'nuts'] },
  { name: 'Payasam',                 category: 'dessert', isVeg: true,  caloriesPerServing: 260, description: 'South Indian lentil-jaggery pudding with coconut milk.', allergens: ['nuts'] },

  // ── Drink ──
  { name: 'Masala Chai',             category: 'drink', isVeg: true,  caloriesPerServing: 80,  description: 'Spiced milk tea with ginger, cardamom and cinnamon.', allergens: ['dairy'] },
  { name: 'Filter Coffee',           category: 'drink', isVeg: true,  caloriesPerServing: 75,  description: 'South Indian decoction coffee with hot milk.', allergens: ['dairy'] },
  { name: 'Mango Lassi',             category: 'drink', isVeg: true,  caloriesPerServing: 180, description: 'Blended yoghurt drink with Alphonso mango pulp.', allergens: ['dairy'] },
  { name: 'Nimbu Pani',              category: 'drink', isVeg: true,  caloriesPerServing: 50,  description: 'Fresh lime water with black salt and cumin.', allergens: [] },
  { name: 'Rose Sherbet',            category: 'drink', isVeg: true,  caloriesPerServing: 90,  description: 'Chilled rose-flavoured sweet drink.', allergens: [] },
  { name: 'Aam Panna',               category: 'drink', isVeg: true,  caloriesPerServing: 70,  description: 'Raw mango cooler with mint and black salt.', allergens: [] },

  // One inactive dish (for demo)
  { name: 'Pork Vindaloo',           category: 'main', isVeg: false, caloriesPerServing: 490, description: 'Goan-style fiery pork curry.', allergens: [], isActive: false },
];

// ─── 3. MENU TEMPLATES  ───────────────────────────────────────────────────────
// We'll reference dish names; resolved to IDs at runtime.

const MENU_TEMPLATES = {
  breakfast: [
    ['Idli Sambar',          'Masala Dosa',         'Filter Coffee',   'Masala Chai'],
    ['Poha',                 'Aloo Paratha',         'Masala Chai',     'Filter Coffee'],
    ['Upma',                 'Bread Toast & Butter', 'Masala Chai',     'Nimbu Pani'],
    ['Puri Bhaji',           'Pesarattu',            'Filter Coffee',   'Masala Chai'],
    ['Vegetable Uttapam',    'Idli Sambar',          'Masala Chai',     'Filter Coffee'],
    ['Aloo Paratha',         'Curd',                 'Masala Chai',     'Cornflakes with Milk'],
    ['Masala Dosa',          'Poha',                 'Filter Coffee',   'Nimbu Pani'],
  ],
  lunch: [
    ['Steamed Rice', 'Chapati', 'Dal Tadka',            'Mixed Vegetable Curry', 'Raita',   'Salad',  'Papad', 'Pickle'],
    ['Steamed Rice', 'Naan',    'Paneer Butter Masala', 'Dal Makhani',           'Raita',   'Salad',  'Papad'],
    ['Chicken Biryani',         'Raita',               'Salad',                 'Papad',   'Curd'],
    ['Veg Biryani',             'Raita',               'Chole Masala',          'Papad',   'Salad'],
    ['Steamed Rice', 'Chapati', 'Rajma Masala',         'Bhindi Masala',         'Curd',    'Papad',  'Salad'],
    ['Steamed Rice', 'Chapati', 'Fish Curry',           'Dal Tadka',             'Raita',   'Papad',  'Pickle'],
    ['Steamed Rice', 'Naan',    'Mutton Rogan Josh',    'Dal Makhani',           'Raita',   'Papad'],
    ['Steamed Rice', 'Chapati', 'Egg Curry',            'Palak Paneer',          'Raita',   'Salad',  'Papad'],
    ['Sambar Rice',  'Chapati', 'Kadhi Pakora',         'Mixed Vegetable Curry', 'Papad',   'Pickle'],
    ['Jeera Rice',   'Naan',    'Chicken Curry',        'Dal Tadka',             'Raita',   'Salad'],
  ],
  snacks: [
    ['Samosa',           'Masala Chai'],
    ['Vada',             'Filter Coffee'],
    ['Pav Bhaji',        'Nimbu Pani'],
    ['Bread Pakora',     'Masala Chai'],
    ['Maggi Noodles',    'Masala Chai'],
    ['Bhel Puri',        'Rose Sherbet'],
    ['Aloo Tikki',       'Masala Chai'],
    ['Matar Kulcha',     'Nimbu Pani'],
    ['Chicken Shawarma', 'Nimbu Pani'],
    ['Egg Roll',         'Masala Chai'],
  ],
  dinner: [
    ['Steamed Rice', 'Chapati', 'Dal Makhani',          'Palak Paneer',     'Raita',  'Salad', 'Papad', 'Gulab Jamun'],
    ['Jeera Rice',   'Naan',    'Paneer Butter Masala', 'Chole Masala',     'Raita',  'Salad', 'Kheer'],
    ['Steamed Rice', 'Chapati', 'Chicken Curry',        'Dal Tadka',        'Raita',  'Salad', 'Papad', 'Ice Cream'],
    ['Chicken Biryani',         'Raita',               'Salad',            'Papad',  'Halwa'],
    ['Veg Biryani',             'Raita',               'Chole Masala',     'Papad',  'Gajar Ka Halwa'],
    ['Steamed Rice', 'Chapati', 'Fish Curry',           'Bhindi Masala',    'Raita',  'Rasgulla'],
    ['Steamed Rice', 'Naan',    'Mutton Rogan Josh',    'Dal Makhani',      'Raita',  'Papad', 'Payasam'],
    ['Steamed Rice', 'Chapati', 'Egg Bhurji',           'Rajma Masala',     'Curd',   'Pickle', 'Gulab Jamun'],
    ['Steamed Rice', 'Chapati', 'Kadhi Pakora',         'Dal Tadka',        'Papad',  'Pickle', 'Kheer'],
    ['Jeera Rice',   'Naan',    'Chicken Keema',        'Mixed Vegetable Curry','Raita','Salad','Ice Cream'],
  ],
};

// ─── 4. POLL TITLES ───────────────────────────────────────────────────────────

const POLL_TITLE_TEMPLATES = [
  (meal) => `What would you like for ${meal} next week?`,
  (meal) => `Choose your favourite ${meal} dish!`,
  (meal) => `Help us plan ${meal} — vote now!`,
  (meal) => `Which ${meal} item should we add?`,
  (meal) => `Vote for your top ${meal} pick!`,
];

// ─── Main seed function ───────────────────────────────────────────────────────

async function seed() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/smart_mess';
  console.log(`\n🔌  Connecting to ${MONGO_URI}…`);
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('✅  Connected.\n');

  // ── Wipe ────────────────────────────────────────────────────────────────────
  if (WIPE) {
    const targets = ONLY || ['users', 'dishes', 'menus', 'qrscans', 'ratings', 'polls', 'pollvotes'];
    if (targets.includes('users'))     { await User.deleteMany();     console.log('🗑   Users wiped.'); }
    if (targets.includes('dishes'))    { await Dish.deleteMany();     console.log('🗑   Dishes wiped.'); }
    if (targets.includes('menus'))     { await Menu.deleteMany();     console.log('🗑   Menus wiped.'); }
    if (targets.includes('qrscans'))   { await QrScan.deleteMany();   console.log('🗑   QR Scans wiped.'); }
    if (targets.includes('ratings'))   { await Rating.deleteMany();   console.log('🗑   Ratings wiped.'); }
    if (targets.includes('polls'))     { await Poll.deleteMany();     console.log('🗑   Polls wiped.'); }
    if (targets.includes('pollvotes')) { await PollVote.deleteMany(); console.log('🗑   Poll votes wiped.'); }
    console.log('');
  }

  // ── 1. Seed users ────────────────────────────────────────────────────────────
  let adminDocs = [], staffDocs = [], studentDocs = [];

  if (only('users')) {
    console.log('👤  Seeding users…');
    const hash = await bcrypt.hash('password123', 10);

    const all = [
      ...RAW_ADMINS.map(u => ({ ...u, passwordHash: hash, role: 'admin', isActive: true })),
      ...RAW_STAFF .map(u => ({ ...u, passwordHash: hash, role: 'staff', isActive: true })),
      ...RAW_STUDENTS.map(u => ({ ...u, passwordHash: hash, role: 'student', isActive: u.isActive ?? true })),
    ];

    for (const u of all) {
      await User.updateOne({ username: u.username }, { $setOnInsert: u }, { upsert: true });
    }

    adminDocs   = await User.find({ role: 'admin' });
    staffDocs   = await User.find({ role: 'staff' });
    studentDocs = await User.find({ role: 'student', isActive: true });

    console.log(`   ✓ ${adminDocs.length} admins, ${staffDocs.length} staff, ${studentDocs.length} students`);
  } else {
    adminDocs   = await User.find({ role: 'admin' });
    staffDocs   = await User.find({ role: 'staff' });
    studentDocs = await User.find({ role: 'student', isActive: true });
  }

  const creatorPool = [...adminDocs, ...staffDocs];

  // ── 2. Seed dishes ───────────────────────────────────────────────────────────
  let dishDocs = [];

  if (only('dishes')) {
    console.log('\n🍽   Seeding dishes…');
    for (const d of RAW_DISHES) {
      const isActive = d.isActive ?? true;
      await Dish.updateOne(
        { name: d.name },
        { $setOnInsert: { ...d, isActive } },
        { upsert: true }
      );
    }
    dishDocs = await Dish.find();
    console.log(`   ✓ ${dishDocs.length} dishes`);
  } else {
    dishDocs = await Dish.find();
  }

  // Build name-to-doc map for menu template resolution
  const dishByName = {};
  dishDocs.forEach(d => { dishByName[d.name] = d; });

  // Helper: resolve template dish names → [ { dishId } ]
  function resolveDishes(names) {
    return names.map(n => dishByName[n]).filter(Boolean).map(d => ({ dishId: d._id }));
  }

  // ── 3. Seed menus (past 14 days + next 7 days) ───────────────────────────────
  if (only('menus')) {
    console.log('\n📅  Seeding menus…');
    let menuCount = 0;

    for (let offset = -14; offset <= 7; offset++) {
      const date      = offset >= 0 ? daysFromNow(offset) : daysAgo(-offset);
      const finalized = offset <= 1; // future > 1 day is draft

      for (const mealType of MEAL_TYPES) {
        const templateArr = MENU_TEMPLATES[mealType];
        const template    = templateArr[(Math.abs(offset) + MEAL_TYPES.indexOf(mealType)) % templateArr.length];
        const dishes      = resolveDishes(template);
        const creator     = rand(creatorPool);

        const existing = await Menu.findOne({ date, mealType });
        if (!existing) {
          await Menu.create({
            date,
            mealType,
            dishes,
            createdBy: creator._id,
            finalized,
            notes: offset === 0 && mealType === 'lunch' ? 'Special menu – Independence Day' : undefined,
          });
          menuCount++;
        }
      }
    }
    console.log(`   ✓ ${menuCount} menus created`);
  }

  // ── 4. Seed QR scans (past 14 days) ─────────────────────────────────────────
  if (only('qrscans') && studentDocs.length > 0) {
    console.log('\n📲  Seeding QR scans…');
    let scanCount = 0;

    const MEAL_START = { breakfast: 8, lunch: 12, snacks: 17, dinner: 20 };

    // Attendance probability varies by meal and day-of-week
    const mealAttendance = { breakfast: 0.60, lunch: 0.88, snacks: 0.55, dinner: 0.82 };

    for (let daysBack = 14; daysBack >= 0; daysBack--) {
      const date = daysAgo(daysBack);
      const dateStr = yyyymmdd(date);
      const dow = date.getDay(); // 0=Sun … 6=Sat
      const weekendFactor = (dow === 0 || dow === 6) ? 0.7 : 1.0;

      for (const mealType of MEAL_TYPES) {
        const baseProb = mealAttendance[mealType] * weekendFactor;
        const startHour = MEAL_START[mealType];

        for (const student of studentDocs) {
          if (Math.random() > baseProb) continue;

          // Build scan time: random slot within the 3-hour window
          const minuteOffset = Math.floor(Math.random() * 180); // 0..179 min
          const scanTime = new Date(`${dateStr}T${String(startHour).padStart(2,'0')}:00:00+05:30`);
          scanTime.setMinutes(scanTime.getMinutes() + minuteOffset);

          const slotIn = clamp(Math.floor(minuteOffset / 30) + 1, 1, 6);

          const existing = await QrScan.findOne({ studentId: student._id, date, mealType });

          // ~3% chance of a duplicate scan (someone scanning twice)
          const hasDuplicate = !existing && Math.random() < 0.03;

          if (!existing) {
            await QrScan.create({
              studentId: student._id,
              date,
              mealType,
              scanTime,
              slotIn,
              isDuplicate: false,
            });
            scanCount++;

            if (hasDuplicate) {
              const dupTime = addMins(scanTime, 5 + Math.floor(Math.random() * 10));
              await QrScan.create({
                studentId: student._id,
                date,
                mealType,
                scanTime: dupTime,
                slotIn,
                isDuplicate: true,
              });
              scanCount++;
            }
          }
        }
      }
    }
    console.log(`   ✓ ${scanCount} QR scans created`);
  }

  // ── 5. Seed ratings (past 10 days) ──────────────────────────────────────────
  if (only('ratings') && studentDocs.length > 0) {
    console.log('\n⭐  Seeding ratings…');
    let ratingCount = 0;

    // Sentiment weights — slightly positive bias (good mess)
    const sentimentWeights = (score) => {
      if (score >= 4) return ['positive', 'positive', 'positive', 'neutral'];
      if (score === 3) return ['neutral', 'neutral', 'positive', 'negative'];
      return ['negative', 'negative', 'neutral'];
    };

    const COMMENTS = {
      positive: [
        'Absolutely delicious today!',
        'Best dish this week.',
        'Perfect spice level.',
        'Fresh and well-cooked.',
        'Really enjoyed it, thank you.',
        'Great flavour, keep it up!',
        'One of my all-time favourites here.',
        'Excellent portion size and taste.',
      ],
      neutral: [
        'Decent, nothing special.',
        'Average taste today.',
        'Could use a bit more spice.',
        'Was okay, not bad.',
        'Standard quality.',
        'A bit bland but edible.',
      ],
      negative: [
        'Overcooked today.',
        'Could be much better.',
        'Too oily for my taste.',
        'Spices were off today.',
        'Not as good as usual.',
        'Was cold when served.',
      ],
    };

    for (let daysBack = 10; daysBack >= 0; daysBack--) {
      const date = daysAgo(daysBack);

      for (const mealType of MEAL_TYPES) {
        // Find the menu for this day
        const menu = await Menu.findOne({ date, mealType, finalized: true }).populate('dishes.dishId');
        if (!menu || menu.dishes.length === 0) continue;

        const menuDishes = menu.dishes.map(d => d.dishId).filter(Boolean);
        if (menuDishes.length === 0) continue;

        // ~45% of students rate at least one dish per meal
        const raters = pick(studentDocs, Math.floor(studentDocs.length * 0.45));

        for (const student of raters) {
          // Each student rates 1–3 dishes from the meal
          const dishesToRate = pick(menuDishes, clamp(Math.floor(Math.random() * 3) + 1, 1, menuDishes.length));

          for (const dish of dishesToRate) {
            // Skip sides/drinks — less likely to be rated individually
            if (['side', 'drink'].includes(dish.category) && Math.random() < 0.7) continue;

            const exists = await Rating.findOne({ studentId: student._id, date, mealType, dishId: dish._id });
            if (exists) continue;

            // Score skewed positive (mean ~3.7)
            const score   = clamp(Math.round(3.7 + (Math.random() - 0.5) * 3.5), 1, 5);
            const sentOpts = sentimentWeights(score);
            const sentiment = rand(sentOpts);
            const addComment = Math.random() < 0.55; // 55% leave a comment

            await Rating.create({
              studentId: student._id,
              date,
              mealType,
              dishId: dish._id,
              rating:  score,
              sentiment,
              comment: addComment ? rand(COMMENTS[sentiment]) : undefined,
            });
            ratingCount++;
          }
        }
      }
    }
    console.log(`   ✓ ${ratingCount} ratings created`);
  }

  // ── 6. Seed polls + votes ────────────────────────────────────────────────────
  if (only('polls') && studentDocs.length > 0) {
    console.log('\n🗳   Seeding polls…');
    let pollCount = 0, voteCount = 0;

    // Dishes suitable for polling (exclude sides/drinks)
    const pollableDishes = dishDocs.filter(d => !['side', 'drink'].includes(d.category) && d.isActive);
    const mainDishes     = pollableDishes.filter(d => d.category === 'main');
    const snackDishes    = pollableDishes.filter(d => d.category === 'snack');

    const pollConfigs = [
      // ── Closed polls (past) ──
      { targetOffset: -6,  mealType: 'lunch',     dishPool: mainDishes,  pickN: 4 },
      { targetOffset: -6,  mealType: 'dinner',    dishPool: mainDishes,  pickN: 3 },
      { targetOffset: -4,  mealType: 'snacks',    dishPool: snackDishes, pickN: 4 },
      { targetOffset: -4,  mealType: 'lunch',     dishPool: mainDishes,  pickN: 4 },
      { targetOffset: -3,  mealType: 'dinner',    dishPool: mainDishes,  pickN: 3 },
      { targetOffset: -2,  mealType: 'breakfast', dishPool: pollableDishes.filter(d => d.category === 'breakfast'), pickN: 3 },
      { targetOffset: -2,  mealType: 'lunch',     dishPool: mainDishes,  pickN: 5 },
      { targetOffset: -1,  mealType: 'dinner',    dishPool: mainDishes,  pickN: 4 },
      // ── Open polls (future) ──
      { targetOffset: 1,   mealType: 'lunch',     dishPool: mainDishes,  pickN: 4 },
      { targetOffset: 1,   mealType: 'dinner',    dishPool: mainDishes,  pickN: 3 },
      { targetOffset: 2,   mealType: 'snacks',    dishPool: snackDishes, pickN: 4 },
      { targetOffset: 2,   mealType: 'breakfast', dishPool: pollableDishes.filter(d => d.category === 'breakfast'), pickN: 3 },
      { targetOffset: 3,   mealType: 'lunch',     dishPool: mainDishes,  pickN: 5 },
      { targetOffset: 3,   mealType: 'dinner',    dishPool: mainDishes,  pickN: 3 },
      { targetOffset: 5,   mealType: 'lunch',     dishPool: mainDishes,  pickN: 4 },
    ];

    const creator = adminDocs[0] || creatorPool[0];

    for (const cfg of pollConfigs) {
      const targetDate = cfg.targetOffset >= 0 ? daysFromNow(cfg.targetOffset) : daysAgo(-cfg.targetOffset);
      const closesAt   = computeClosesAt(targetDate, cfg.mealType);
      const isOpen     = closesAt > new Date();

      const chosen  = pick(cfg.dishPool, Math.min(cfg.pickN, cfg.dishPool.length));
      if (chosen.length < 2) continue;

      const titleFn = POLL_TITLE_TEMPLATES[pollCount % POLL_TITLE_TEMPLATES.length];

      const existing = await Poll.findOne({ targetDate, mealType: cfg.mealType });
      let poll = existing;
      if (!existing) {
        poll = await Poll.create({
          title:      titleFn(cfg.mealType),
          targetDate,
          mealType:   cfg.mealType,
          dishes:     chosen.map(d => d._id),
          closesAt,
          createdBy:  creator._id,
        });
        pollCount++;
      }

      // Seed votes — past polls get near-full participation, open ones partial
      const participationRate = isOpen ? 0.3 : 0.75;
      const voters = pick(studentDocs, Math.floor(studentDocs.length * participationRate));

      for (const student of voters) {
        const exists = await PollVote.findOne({ pollId: poll._id, studentId: student._id });
        if (exists) continue;

        // Slight preference for first dish (simulates a "winner")
        const weights = chosen.map((_, i) => Math.max(0.1, 1 - i * 0.12));
        const total   = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        let votedDish = chosen[chosen.length - 1];
        for (let i = 0; i < chosen.length; i++) {
          r -= weights[i];
          if (r <= 0) { votedDish = chosen[i]; break; }
        }

        await PollVote.create({
          pollId:    poll._id,
          studentId: student._id,
          dishId:    votedDish._id,
        });
        voteCount++;
      }
    }
    console.log(`   ✓ ${pollCount} polls, ${voteCount} votes created`);
  }

  // ── Done ─────────────────────────────────────────────────────────────────────
  console.log('\n🎉  Seed complete!\n');
  console.log('─'.repeat(50));
  console.log('  Default credentials for all accounts:');
  console.log('  Password: password123');
  console.log('');
  console.log('  Admin    →  username: admin');
  console.log('  Staff    →  username: ravi.kumar');
  console.log('  Student  →  username: aarav.sharma');
  console.log('─'.repeat(50));
  console.log('');

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('\n❌  Seed failed:', err.message);
  console.error(err.stack);
  process.exit(1);
});
