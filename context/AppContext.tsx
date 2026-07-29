import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type Role = "customer" | "rider" | "restaurant";
export type OrderStatus =
  | "placed"
  | "accepted"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type VehicleType = "car" | "motorbike" | "bicycle" | "on_foot";

export interface UserProfile {
  name: string;
  phone: string;
  savedAddresses: string[];
  restaurantId?: string;
  verificationStatus?: "unverified" | "pending" | "verified" | "rejected";
  ratedOrders?: string[];
  vehicleType?: VehicleType;
  nationalId?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  category: string;
  rating: number;
  deliveryTime: string;
  deliveryFee: number;
  distance: string;
  imageIndex: number;
  isOpen: boolean;
  address: string;
  menu: MenuItem[];
  // Zimbabwe compliance fields
  healthCertNumber?: string;
  lastInspectionDate?: string;
  licenseExpiry?: string;
  cleanlinessScore?: 1 | 2 | 3 | 4 | 5;
  foodSafetyCert?: "haccp" | "fssc22000" | "none";
}

export interface CartItem {
  menuItemId: string;
  menuItemName: string;
  menuItemPrice: number;
  restaurantId: string;
  restaurantName: string;
  quantity: number;
}

export interface OrderRating {
  restaurantStars: number;
  driverStars?: number;
  comment?: string;
}

export interface DriverInfo {
  name: string;
  vehicleType: VehicleType | string;
  nationalId?: string;
  driverType: "phanda_network" | "restaurant_owned";
}

export interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  items: CartItem[];
  status: OrderStatus;
  total: number;
  deliveryFee: number;
  address: string;
  placedAt: number;
  estimatedMinutes: number;
  statusChangedAt: number;
  riderId?: string;
  paymentMethod?: string;
  rating?: OrderRating;
  driverInfo?: DriverInfo;
}

export interface DeliveryJob {
  id: string;
  orderId: string;
  restaurantName: string;
  restaurantAddress: string;
  deliveryAddress: string;
  earnings: number;
  itemCount: number;
  status: "available" | "accepted" | "picked_up" | "delivered";
  acceptedAt?: number;
  driverType?: "phanda_network" | "restaurant_owned";
}

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

const STATUS_AUTO_ADVANCE_MS: Partial<Record<OrderStatus, number>> = {
  placed: 6000,
  accepted: 10000,
  preparing: 25000,
  ready: 7000,
};

const STATUS_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: "accepted",
  accepted: "preparing",
  preparing: "ready",
  ready: "out_for_delivery",
};

const RESTAURANTS: Restaurant[] = [
  {
    id: "r1",
    name: "Chicken Inn",
    category: "Fast Food",
    rating: 4.3,
    deliveryTime: "15-25 min",
    deliveryFee: 1.5,
    distance: "0.4 km",
    imageIndex: 0,
    isOpen: true,
    address: "64 Jason Moyo Ave, Bulawayo CBD",
    menu: [
      { id: "r1m1", name: "Streetwise 2", description: "2 pieces of golden crispy fried chicken seasoned with Chicken Inn's signature spice blend, served hot and fresh.", price: 2.5, category: "Chicken" },
      { id: "r1m2", name: "Streetwise 4", description: "4 pieces of golden crispy fried chicken — perfect for sharing or a big appetite. Seasoned to perfection.", price: 4.8, category: "Chicken" },
      { id: "r1m3", name: "Chicken Burger", description: "A juicy crispy chicken fillet in a soft sesame bun with fresh lettuce, tomato and mayo. A Bulawayo classic.", price: 3.0, category: "Burgers" },
      { id: "r1m4", name: "Family Bucket", description: "8 pieces of golden fried chicken, perfect for the whole family. Includes 2 large chips and 4 dinner rolls.", price: 9.5, category: "Chicken" },
      { id: "r1m5", name: "Zinger Burger", description: "Spicy flame-grilled chicken fillet with zesty sauce, lettuce and pickles in a toasted bun.", price: 3.5, category: "Burgers" },
      { id: "r1m6", name: "Chips Regular", description: "Golden crispy chips fried fresh to order, lightly salted.", price: 1.2, category: "Sides" },
      { id: "r1m7", name: "Chips Large", description: "A generous large serving of golden crispy chips, perfect as a side or snack.", price: 1.8, category: "Sides" },
      { id: "r1m8", name: "Coleslaw", description: "Creamy homestyle coleslaw made fresh daily — the perfect companion to your chicken.", price: 0.9, category: "Sides" },
      { id: "r1m9", name: "Soft Drink 500ml", description: "Your choice of Coca-Cola, Fanta Orange, Sprite or Stoney Ginger Beer. Ice cold and refreshing.", price: 0.8, category: "Drinks" },
      { id: "r1m10", name: "Bottled Water", description: "500ml chilled still water.", price: 0.5, category: "Drinks" },
    ],
  },
  {
    id: "r2",
    name: "Ocean Basket",
    category: "Seafood",
    rating: 4.6,
    deliveryTime: "20-35 min",
    deliveryFee: 2.0,
    distance: "0.8 km",
    imageIndex: 1,
    isOpen: true,
    address: "12 Fife St, Bulawayo CBD",
    menu: [
      { id: "r2m1", name: "Grilled Sole", description: "Fresh sole fillet grilled to perfection with lemon butter sauce, served with seasonal vegetables and your choice of starch.", price: 8.5, category: "Fish" },
      { id: "r2m2", name: "Fish & Chips", description: "Golden beer-battered hake fillet with a side of crispy chips and homemade tartare sauce.", price: 6.0, category: "Fish" },
      { id: "r2m3", name: "Calamari", description: "Tender calamari rings lightly crumbed and fried, served with tartare sauce and a wedge of lemon.", price: 7.5, category: "Seafood" },
      { id: "r2m4", name: "Seafood Platter", description: "A generous feast of hake, calamari and tiger prawns grilled or fried, served with chips, salad and sauces.", price: 15.0, category: "Platters" },
      { id: "r2m5", name: "Prawn Skewer", description: "Flame-grilled tiger prawns on skewer, basted with garlic lemon butter. Served with rice and salad.", price: 9.0, category: "Seafood" },
      { id: "r2m6", name: "Garlic Prawns", description: "Juicy prawns sautéed in a rich garlic butter and white wine sauce. Served with crusty bread.", price: 10.5, category: "Seafood" },
      { id: "r2m7", name: "Calamari & Chips Combo", description: "A hearty combo of golden calamari rings and crispy chips — a crowd favourite.", price: 8.0, category: "Platters" },
      { id: "r2m8", name: "Greek Salad", description: "Fresh tomatoes, cucumber, olives, feta cheese and red onion with olive oil dressing.", price: 4.5, category: "Sides" },
    ],
  },
  {
    id: "r3",
    name: "Nando's",
    category: "Peri Peri",
    rating: 4.5,
    deliveryTime: "20-30 min",
    deliveryFee: 1.8,
    distance: "0.6 km",
    imageIndex: 2,
    isOpen: true,
    address: "29 Samuel Parirenyatwa St, Bulawayo CBD",
    menu: [
      { id: "r3m1", name: "Quarter Chicken", description: "Flame-grilled peri peri chicken quarter basted in your chosen heat level — Lemon & Herb, Medium or Hot.", price: 5.0, category: "Chicken" },
      { id: "r3m2", name: "Half Chicken", description: "Flame-grilled peri peri half chicken with your choice of 2 sides. Juicy, smoky and full of flavour.", price: 9.5, category: "Chicken" },
      { id: "r3m3", name: "Whole Chicken", description: "A whole flame-grilled peri peri chicken with 3 sides. Feeds the whole family!", price: 17.0, category: "Chicken" },
      { id: "r3m4", name: "Chicken Wrap", description: "Peri peri chicken strips, lettuce, tomato, cheese and peri mayo in a soft grilled tortilla.", price: 4.5, category: "Wraps" },
      { id: "r3m5", name: "Chicken Pitta", description: "Grilled chicken strips in a warm pitta bread with Mediterranean salad and garlic sauce.", price: 4.8, category: "Wraps" },
      { id: "r3m6", name: "Family Platter", description: "A whole chicken, 3 sides of your choice, and 4 rolls — the perfect family meal.", price: 18.0, category: "Platters" },
      { id: "r3m7", name: "Peri Chips", description: "Crispy golden chips dusted with peri peri seasoning. Addictively good.", price: 2.5, category: "Sides" },
      { id: "r3m8", name: "Macho Peas", description: "Mushy peas with mint and peri drizzle — a Nando's signature side.", price: 2.0, category: "Sides" },
      { id: "r3m9", name: "Frozen Yoghurt", description: "Creamy swirled frozen yoghurt in a cone — the perfect cool finish to a spicy meal.", price: 2.0, category: "Desserts" },
    ],
  },
  {
    id: "r4",
    name: "Pizza Inn",
    category: "Pizza",
    rating: 4.1,
    deliveryTime: "25-40 min",
    deliveryFee: 1.5,
    distance: "1.1 km",
    imageIndex: 0,
    isOpen: true,
    address: "47 George Silundika St, Bulawayo CBD",
    menu: [
      { id: "r4m1", name: "Margherita", description: "Classic thin-crust pizza with rich tomato sauce, fresh mozzarella and fragrant basil leaves.", price: 5.5, category: "Pizzas" },
      { id: "r4m2", name: "Beef Sensation", description: "Seasoned minced beef, green peppers, mushrooms and mozzarella on a tomato base.", price: 7.0, category: "Pizzas" },
      { id: "r4m3", name: "Veggie Delight", description: "Fresh garden vegetables — peppers, mushrooms, onions, olives and spinach on a garlic olive oil base.", price: 6.0, category: "Pizzas" },
      { id: "r4m4", name: "Chicken Tikka", description: "Spiced tandoori chicken, red onions, peppers and mozzarella with a creamy tikka sauce base.", price: 7.5, category: "Pizzas" },
      { id: "r4m5", name: "BBQ Meat Feast", description: "Pepperoni, beef strips, ham and bacon on a smoky BBQ sauce base with double cheese.", price: 8.5, category: "Pizzas" },
      { id: "r4m6", name: "Hawaiian", description: "Ham and pineapple on a tomato sauce base with mozzarella cheese.", price: 6.5, category: "Pizzas" },
      { id: "r4m7", name: "Garlic Bread", description: "Toasted Italian bread with herb garlic butter, served warm.", price: 2.0, category: "Sides" },
      { id: "r4m8", name: "Cheesy Garlic Bread", description: "Garlic bread topped with melted mozzarella cheese.", price: 2.8, category: "Sides" },
      { id: "r4m9", name: "Potato Wedges", description: "Thick-cut seasoned potato wedges with sour cream dipping sauce.", price: 2.5, category: "Sides" },
    ],
  },
  {
    id: "r5",
    name: "Cafe Indaba",
    category: "African Cuisine",
    rating: 4.4,
    deliveryTime: "20-30 min",
    deliveryFee: 1.2,
    distance: "0.3 km",
    imageIndex: 1,
    isOpen: true,
    address: "15 Leopold Takawira Ave, Bulawayo CBD",
    menu: [
      { id: "r5m1", name: "Sadza & Beef Stew", description: "Traditional white maize sadza served with slow-cooked beef stew in a rich tomato and onion gravy.", price: 4.0, category: "Mains" },
      { id: "r5m2", name: "Grilled Chicken & Veg", description: "Char-grilled chicken breast marinated in African spices, served with seasonal roasted vegetables.", price: 4.5, category: "Mains" },
      { id: "r5m3", name: "Oxtail & Sadza", description: "Tender slow-braised oxtail in a deep rich gravy, served with sadza and greens.", price: 6.0, category: "Mains" },
      { id: "r5m4", name: "Matemba & Greens", description: "Sun-dried small fish (matemba) cooked with covo greens, tomatoes and onions. Served with sadza.", price: 3.5, category: "Mains" },
      { id: "r5m5", name: "Traditional Breakfast", description: "Two eggs your way, baked beans, grilled boerewors, sautéed mushrooms and toast.", price: 3.5, category: "Breakfast" },
      { id: "r5m6", name: "Boerewors Roll", description: "Grilled boerewors in a fresh hotdog roll with tomato relish and mustard.", price: 2.5, category: "Breakfast" },
      { id: "r5m7", name: "Maheu", description: "Chilled traditional fermented maize drink — slightly sweet and very refreshing.", price: 1.0, category: "Drinks" },
      { id: "r5m8", name: "Mazoe Orange", description: "Chilled glass of Zimbabwe's beloved Mazoe Orange Crush.", price: 0.8, category: "Drinks" },
    ],
  },
  {
    id: "r6",
    name: "Steers",
    category: "Burgers",
    rating: 4.2,
    deliveryTime: "15-25 min",
    deliveryFee: 1.5,
    distance: "0.7 km",
    imageIndex: 2,
    isOpen: false,
    address: "88 Robert Mugabe Way, Bulawayo CBD",
    menu: [
      { id: "r6m1", name: "Classic Burger", description: "Juicy flame-grilled beef patty with lettuce, tomato, pickles and Steers special sauce in a toasted bun.", price: 4.0, category: "Burgers" },
      { id: "r6m2", name: "Double Beef Burger", description: "Two flame-grilled beef patties with double cheese, lettuce, tomato and sauce.", price: 6.5, category: "Burgers" },
      { id: "r6m3", name: "Bacon Cheese Burger", description: "Flame-grilled beef patty with crispy bacon, melted cheddar and all the trimmings.", price: 5.5, category: "Burgers" },
      { id: "r6m4", name: "Loaded Chips", description: "Crispy chips loaded with nacho cheese sauce, jalapeños and sour cream.", price: 2.5, category: "Sides" },
      { id: "r6m5", name: "Onion Rings", description: "Thick crispy battered onion rings served with a smoky dipping sauce.", price: 2.0, category: "Sides" },
      { id: "r6m6", name: "Steers Combo", description: "Classic burger + large chips + 500ml soft drink. The full deal.", price: 7.0, category: "Combos" },
    ],
  },
  {
    id: "r7",
    name: "Bains Game Lodge Restaurant",
    category: "Grills",
    rating: 4.7,
    deliveryTime: "30-45 min",
    deliveryFee: 3.0,
    distance: "2.1 km",
    imageIndex: 0,
    isOpen: true,
    address: "Bains Avenue, Suburbs, Bulawayo",
    menu: [
      { id: "r7m1", name: "Nyama Choma", description: "Slow-roasted goat meat marinated in aromatic African herbs and spices, served with ugali and kachumbari salad.", price: 12.0, category: "Grills" },
      { id: "r7m2", name: "T-Bone Steak", description: "Generous 400g T-bone steak flame-grilled to your preference, served with chips and garden salad.", price: 18.0, category: "Grills" },
      { id: "r7m3", name: "Boerewors Platter", description: "500g of traditional boerewors with pap, chakalaka and gravy.", price: 10.0, category: "Grills" },
      { id: "r7m4", name: "Spare Ribs", description: "Full rack of pork ribs slow-braised and finished on the grill with smoky BBQ glaze.", price: 14.0, category: "Grills" },
      { id: "r7m5", name: "Mixed Grill Platter", description: "Steak, boerewors, chicken, lamb chop and ribs. For serious meat lovers.", price: 22.0, category: "Platters" },
      { id: "r7m6", name: "Game Meat Skewer", description: "Kudu and impala meat skewers marinated in wild herb marinade, served with roasted sweet potato.", price: 16.0, category: "Grills" },
    ],
  },
  {
    id: "r8",
    name: "The Cattleman",
    category: "Steakhouse",
    rating: 4.5,
    deliveryTime: "25-40 min",
    deliveryFee: 2.5,
    distance: "1.4 km",
    imageIndex: 1,
    isOpen: true,
    address: "Cnr Fort & 9th Ave, Bulawayo",
    menu: [
      { id: "r8m1", name: "Sirloin Steak 300g", description: "Prime grain-fed sirloin grilled to your liking with herb butter, served with chips and salad.", price: 15.0, category: "Steaks" },
      { id: "r8m2", name: "Ribeye 350g", description: "Rich marbled ribeye full of deep flavour — the steak lover's favourite.", price: 19.0, category: "Steaks" },
      { id: "r8m3", name: "Fillet Mignon 200g", description: "Tender fillet mignon wrapped in bacon, served with creamy mushroom sauce and vegetables.", price: 20.0, category: "Steaks" },
      { id: "r8m4", name: "Beef Burger", description: "Hand-pressed wagyu beef patty on a brioche bun with caramelised onion, brie and rocket.", price: 8.5, category: "Burgers" },
      { id: "r8m5", name: "Creamy Mushroom Sauce", description: "Rich, velvety mushroom cream sauce — add to any steak.", price: 1.5, category: "Extras" },
      { id: "r8m6", name: "Peppercorn Sauce", description: "Classic green peppercorn cream sauce, a perfect steak companion.", price: 1.5, category: "Extras" },
      { id: "r8m7", name: "Crème Brûlée", description: "Classic French crème brûlée with a perfectly caramelised sugar crust.", price: 4.5, category: "Desserts" },
    ],
  },
  {
    id: "r9",
    name: "Spur Steak Ranch",
    category: "Family Grill",
    rating: 4.3,
    deliveryTime: "20-35 min",
    deliveryFee: 2.0,
    distance: "1.0 km",
    imageIndex: 2,
    isOpen: true,
    address: "Ascot Shopping Centre, Bulawayo",
    menu: [
      { id: "r9m1", name: "Spur Burger", description: "A massive flame-grilled beef burger with Spur's signature sauce, loaded with toppings.", price: 7.0, category: "Burgers" },
      { id: "r9m2", name: "200g Rump Steak", description: "Tender rump steak grilled your way with chips or baked potato and salad.", price: 11.0, category: "Steaks" },
      { id: "r9m3", name: "Chicken Strips", description: "Golden crumbed chicken strips served with chips and honey mustard dipping sauce.", price: 6.5, category: "Chicken" },
      { id: "r9m4", name: "Baby Back Ribs Half Rack", description: "Slow-cooked baby back ribs with Spur's BBQ glaze, chips and coleslaw.", price: 12.0, category: "Ribs" },
      { id: "r9m5", name: "Full Rack Ribs", description: "A full rack of Spur's famous BBQ ribs — the ultimate rib experience.", price: 20.0, category: "Ribs" },
      { id: "r9m6", name: "Kids Cheeseburger", description: "A mini flame-grilled cheeseburger for little ones, with chips and a fruit juice.", price: 4.0, category: "Kids" },
      { id: "r9m7", name: "Chocolate Brownie", description: "Warm chocolate brownie with vanilla ice cream and chocolate sauce.", price: 3.5, category: "Desserts" },
    ],
  },
  {
    id: "r10",
    name: "Kung Fu Chinese",
    category: "Chinese",
    rating: 4.0,
    deliveryTime: "25-40 min",
    deliveryFee: 1.8,
    distance: "0.9 km",
    imageIndex: 0,
    isOpen: true,
    address: "5th Ave & Jason Moyo, Bulawayo CBD",
    menu: [
      { id: "r10m1", name: "Kung Pao Chicken", description: "Diced chicken stir-fried with peanuts, dried chilli and vegetables in a savoury Sichuan sauce.", price: 6.5, category: "Chicken" },
      { id: "r10m2", name: "Beef Fried Rice", description: "Wok-tossed fragrant rice with tender beef strips, egg, spring onion and soy sauce.", price: 5.5, category: "Rice" },
      { id: "r10m3", name: "Sweet & Sour Pork", description: "Crispy pork in a tangy sweet and sour sauce with pineapple and peppers.", price: 7.0, category: "Pork" },
      { id: "r10m4", name: "Dim Sum Basket", description: "Steamed pork and prawn dumplings served with soy and chilli dipping sauces.", price: 5.0, category: "Starters" },
      { id: "r10m5", name: "Spring Rolls (4pcs)", description: "Crispy vegetable spring rolls served with sweet chilli sauce.", price: 3.5, category: "Starters" },
      { id: "r10m6", name: "Chow Mein Noodles", description: "Stir-fried egg noodles with vegetables and your choice of chicken or beef.", price: 6.0, category: "Noodles" },
      { id: "r10m7", name: "Wonton Soup", description: "Light broth with pork and prawn wontons, spring onion and sesame oil.", price: 4.0, category: "Soups" },
    ],
  },
  {
    id: "r11",
    name: "Raj's Indian Kitchen",
    category: "Indian",
    rating: 4.6,
    deliveryTime: "25-40 min",
    deliveryFee: 2.0,
    distance: "1.2 km",
    imageIndex: 1,
    isOpen: true,
    address: "Lobengula St, Bulawayo CBD",
    menu: [
      { id: "r11m1", name: "Butter Chicken", description: "Tender chicken in a rich, creamy tomato and butter sauce. Mildly spiced and deeply satisfying. Served with basmati rice.", price: 8.0, category: "Curries" },
      { id: "r11m2", name: "Lamb Rogan Josh", description: "Slow-cooked Kashmiri-style lamb curry with aromatic whole spices and a deep red sauce.", price: 9.5, category: "Curries" },
      { id: "r11m3", name: "Palak Paneer", description: "Fresh cottage cheese cubes in a smooth, spiced spinach gravy. A vegetarian favourite.", price: 7.0, category: "Curries" },
      { id: "r11m4", name: "Chicken Biryani", description: "Fragrant long-grain basmati rice layered with spiced chicken, caramelised onions and saffron.", price: 9.0, category: "Biryani" },
      { id: "r11m5", name: "Garlic Naan", description: "Soft oven-baked leavened bread brushed with garlic butter. Perfect for scooping curry.", price: 1.5, category: "Breads" },
      { id: "r11m6", name: "Samosa (3pcs)", description: "Crispy pastry triangles filled with spiced potatoes and peas, served with mint chutney.", price: 3.0, category: "Starters" },
      { id: "r11m7", name: "Mango Lassi", description: "Chilled blended yoghurt drink with sweet Alphonso mango — the perfect cooler.", price: 2.5, category: "Drinks" },
    ],
  },
  {
    id: "r12",
    name: "The Breakfast Club",
    category: "Breakfast",
    rating: 4.4,
    deliveryTime: "15-25 min",
    deliveryFee: 1.0,
    distance: "0.5 km",
    imageIndex: 2,
    isOpen: true,
    address: "Fife St & 9th Ave, Bulawayo CBD",
    menu: [
      { id: "r12m1", name: "Full English Breakfast", description: "Two eggs your way, grilled bacon, pork sausages, baked beans, grilled tomato, sautéed mushrooms and toast. The works.", price: 5.5, category: "Breakfast" },
      { id: "r12m2", name: "French Toast Stack", description: "Thick-sliced brioche dipped in vanilla egg custard, pan-fried golden, topped with fresh berries and maple syrup.", price: 4.5, category: "Breakfast" },
      { id: "r12m3", name: "Avocado Toast", description: "Sourdough toast with smashed avocado, cherry tomatoes, feta, chilli flakes and a poached egg on top.", price: 4.0, category: "Breakfast" },
      { id: "r12m4", name: "Pancake Stack", description: "Fluffy buttermilk pancakes served with butter, maple syrup and your choice of banana or berries.", price: 4.0, category: "Breakfast" },
      { id: "r12m5", name: "Smoked Salmon Bagel", description: "Toasted sesame bagel with cream cheese, smoked salmon, capers, red onion and dill.", price: 5.0, category: "Breakfast" },
      { id: "r12m6", name: "Espresso", description: "A double shot of freshly ground single-origin espresso.", price: 1.5, category: "Drinks" },
      { id: "r12m7", name: "Flat White", description: "Velvety microfoam milk over a double espresso — smooth and strong.", price: 2.0, category: "Drinks" },
      { id: "r12m8", name: "Fresh Orange Juice", description: "Freshly squeezed orange juice, no sugar added.", price: 2.5, category: "Drinks" },
    ],
  },
];

const DEFAULT_PROFILE: UserProfile = { name: "", phone: "", savedAddresses: [], restaurantId: "r1", verificationStatus: "unverified", ratedOrders: [] };

interface AppContextType {
  role: Role | null;
  isLoading: boolean;
  setRole: (role: Role | null) => void;
  hasSeenOnboarding: boolean;
  setHasSeenOnboarding: (value: boolean) => Promise<void>;
  userProfile: UserProfile;
  setUserProfile: (profile: UserProfile) => Promise<void>;
  addSavedAddress: (address: string) => Promise<void>;
  removeSavedAddress: (address: string) => Promise<void>;
  restaurants: Restaurant[];
  getRestaurant: (id: string) => Restaurant | undefined;
  addMenuItem: (restaurantId: string, item: Omit<MenuItem, "id">) => void;
  updateMenuItem: (restaurantId: string, item: MenuItem) => void;
  removeMenuItem: (restaurantId: string, menuItemId: string) => void;
  toggleMenuItemAvailability: (restaurantId: string, menuItemId: string) => void;
  updateRestaurantProfile: (restaurantId: string, fields: Partial<Pick<Restaurant, "healthCertNumber" | "lastInspectionDate" | "licenseExpiry" | "cleanlinessScore" | "foodSafetyCert">>) => void;
  cart: CartItem[];
  cartRestaurantId: string | null;
  addToCart: (item: MenuItem, restaurant: Restaurant) => void;
  removeFromCart: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  orders: Order[];
  placeOrder: (address: string, paymentMethod?: string) => string;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  cancelOrder: (orderId: string) => void;
  rateOrder: (orderId: string, rating: OrderRating) => void;
  deliveryJobs: DeliveryJob[];
  acceptJob: (jobId: string) => void;
  updateJobStatus: (jobId: string, status: "picked_up" | "delivered") => void;
  activeJob: DeliveryJob | null;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboardingState] = useState(false);
  const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_PROFILE);
  const [restaurants, setRestaurantsState] = useState<Restaurant[]>(RESTAURANTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartRestaurantId, setCartRestaurantId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryJobs, setDeliveryJobs] = useState<DeliveryJob[]>([]);
  const ordersRef = useRef<Order[]>([]);
  const userProfileRef = useRef<UserProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    userProfileRef.current = userProfile;
  }, [userProfile]);

  useEffect(() => {
    const load = async () => {
      try {
        const [savedRole, savedProfile, savedCart, savedCartRest, savedOrders, savedJobs, savedRestaurants, savedOnboarding] =
          await Promise.all([
            AsyncStorage.getItem("role"),
            AsyncStorage.getItem("userProfile"),
            AsyncStorage.getItem("cart"),
            AsyncStorage.getItem("cartRestaurantId"),
            AsyncStorage.getItem("orders"),
            AsyncStorage.getItem("deliveryJobs"),
            AsyncStorage.getItem("restaurants"),
            AsyncStorage.getItem("hasSeenOnboarding"),
          ]);
        if (savedRole) setRoleState(savedRole as Role);
        if (savedProfile) setUserProfileState(JSON.parse(savedProfile));
        if (savedCart) setCart(JSON.parse(savedCart));
        if (savedCartRest) setCartRestaurantId(savedCartRest);
        if (savedOrders) setOrders(JSON.parse(savedOrders));
        if (savedJobs) setDeliveryJobs(JSON.parse(savedJobs));
        if (savedRestaurants) setRestaurantsState(JSON.parse(savedRestaurants));
        if (savedOnboarding === "true") setHasSeenOnboardingState(true);
      } catch (_) {}
      setIsLoading(false);
    };
    load();
  }, []);

  const advanceOrderStatus = useCallback((orderId: string) => {
    setOrders((prev) => {
      const order = prev.find((o) => o.id === orderId);
      if (!order) return prev;
      const next = STATUS_NEXT[order.status];
      if (!next) return prev;
      const updated = prev.map((o) =>
        o.id === orderId ? { ...o, status: next, statusChangedAt: Date.now() } : o
      );
      AsyncStorage.setItem("orders", JSON.stringify(updated));
      return updated;
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      ordersRef.current.forEach((order) => {
        if (order.status === "delivered" || order.status === "cancelled") return;
        const delay = STATUS_AUTO_ADVANCE_MS[order.status];
        if (!delay) return;
        const changedAt = order.statusChangedAt ?? order.placedAt;
        if (now - changedAt >= delay) {
          advanceOrderStatus(order.id);
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [advanceOrderStatus]);

  const setRole = useCallback(async (newRole: Role | null) => {
    setRoleState(newRole);
    if (newRole) {
      await AsyncStorage.setItem("role", newRole);
    } else {
      await AsyncStorage.removeItem("role");
      const cleared: UserProfile = DEFAULT_PROFILE;
      setUserProfileState(cleared);
      await AsyncStorage.removeItem("userProfile");
    }
  }, []);

  const setUserProfile = useCallback(async (profile: UserProfile) => {
    setUserProfileState(profile);
    await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
  }, []);

  const addSavedAddress = useCallback(async (address: string) => {
    setUserProfileState((prev) => {
      if (prev.savedAddresses.includes(address)) return prev;
      const updated = { ...prev, savedAddresses: [address, ...prev.savedAddresses] };
      AsyncStorage.setItem("userProfile", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const removeSavedAddress = useCallback(async (address: string) => {
    setUserProfileState((prev) => {
      const updated = { ...prev, savedAddresses: prev.savedAddresses.filter((a) => a !== address) };
      AsyncStorage.setItem("userProfile", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const addToCart = useCallback(
    async (item: MenuItem, restaurant: Restaurant) => {
      let newCart: CartItem[];
      let newRestId: string | null = cartRestaurantId;

      if (cartRestaurantId && cartRestaurantId !== restaurant.id) {
        newCart = [{ menuItemId: item.id, menuItemName: item.name, menuItemPrice: item.price, restaurantId: restaurant.id, restaurantName: restaurant.name, quantity: 1 }];
        newRestId = restaurant.id;
      } else {
        const existing = cart.find((c) => c.menuItemId === item.id);
        if (existing) {
          newCart = cart.map((c) => c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c);
        } else {
          newCart = [...cart, { menuItemId: item.id, menuItemName: item.name, menuItemPrice: item.price, restaurantId: restaurant.id, restaurantName: restaurant.name, quantity: 1 }];
          newRestId = restaurant.id;
        }
      }
      setCart(newCart);
      setCartRestaurantId(newRestId);
      await AsyncStorage.setItem("cart", JSON.stringify(newCart));
      await AsyncStorage.setItem("cartRestaurantId", newRestId ?? "");
    },
    [cart, cartRestaurantId]
  );

  const removeFromCart = useCallback(
    async (menuItemId: string) => {
      const newCart = cart.filter((c) => c.menuItemId !== menuItemId);
      const newRestId = newCart.length > 0 ? cartRestaurantId : null;
      setCart(newCart);
      setCartRestaurantId(newRestId);
      await AsyncStorage.setItem("cart", JSON.stringify(newCart));
      await AsyncStorage.setItem("cartRestaurantId", newRestId ?? "");
    },
    [cart, cartRestaurantId]
  );

  const updateQuantity = useCallback(
    async (menuItemId: string, quantity: number) => {
      let newCart: CartItem[];
      if (quantity <= 0) {
        newCart = cart.filter((c) => c.menuItemId !== menuItemId);
      } else {
        newCart = cart.map((c) => c.menuItemId === menuItemId ? { ...c, quantity } : c);
      }
      const newRestId = newCart.length > 0 ? cartRestaurantId : null;
      setCart(newCart);
      setCartRestaurantId(newRestId);
      await AsyncStorage.setItem("cart", JSON.stringify(newCart));
      await AsyncStorage.setItem("cartRestaurantId", newRestId ?? "");
    },
    [cart, cartRestaurantId]
  );

  const clearCart = useCallback(async () => {
    setCart([]);
    setCartRestaurantId(null);
    await AsyncStorage.setItem("cart", JSON.stringify([]));
    await AsyncStorage.removeItem("cartRestaurantId");
  }, []);

  const cartTotal = cart.reduce((sum, item) => sum + item.menuItemPrice * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const placeOrder = useCallback(
    (address: string, paymentMethod?: string): string => {
      const restaurant = restaurants.find((r) => r.id === cartRestaurantId);
      if (!restaurant || cart.length === 0) return "";
      const orderId = genId();
      const deliveryFee = restaurant.deliveryFee;
      const now = Date.now();
      const order: Order = {
        id: orderId,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantAddress: restaurant.address,
        items: [...cart],
        status: "placed",
        total: cartTotal + deliveryFee,
        deliveryFee,
        address,
        placedAt: now,
        estimatedMinutes: 25,
        statusChangedAt: now,
        paymentMethod: paymentMethod ?? "Cash on Delivery",
      };
      const job: DeliveryJob = {
        id: genId(),
        orderId,
        restaurantName: restaurant.name,
        restaurantAddress: restaurant.address,
        deliveryAddress: address,
        earnings: parseFloat((deliveryFee * 0.7).toFixed(2)),
        itemCount: cartCount,
        status: "available",
      };
      const newOrders = [order, ...orders];
      const newJobs = [job, ...deliveryJobs];
      setOrders(newOrders);
      setDeliveryJobs(newJobs);
      AsyncStorage.setItem("orders", JSON.stringify(newOrders));
      AsyncStorage.setItem("deliveryJobs", JSON.stringify(newJobs));
      setCart([]);
      setCartRestaurantId(null);
      AsyncStorage.setItem("cart", JSON.stringify([]));
      AsyncStorage.removeItem("cartRestaurantId");
      return orderId;
    },
    [cart, cartRestaurantId, cartTotal, cartCount, orders, deliveryJobs, restaurants]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) => {
        const updated = prev.map((o) =>
          o.id === orderId ? { ...o, status, statusChangedAt: Date.now() } : o
        );
        AsyncStorage.setItem("orders", JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) => {
        const order = prev.find((o) => o.id === orderId);
        if (!order || (order.status !== "placed" && order.status !== "accepted")) return prev;
        const updated = prev.map((o) =>
          o.id === orderId ? { ...o, status: "cancelled" as const, statusChangedAt: Date.now() } : o
        );
        AsyncStorage.setItem("orders", JSON.stringify(updated));
        return updated;
      });
      setDeliveryJobs((prev) => {
        const updated = prev.filter((j) => j.orderId !== orderId);
        AsyncStorage.setItem("deliveryJobs", JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const acceptJob = useCallback(
    (jobId: string) => {
      const newJobs = deliveryJobs.map((j) => j.id === jobId ? { ...j, status: "accepted" as const, acceptedAt: Date.now() } : j);
      setDeliveryJobs(newJobs);
      AsyncStorage.setItem("deliveryJobs", JSON.stringify(newJobs));
      const job = deliveryJobs.find((j) => j.id === jobId);
      if (job) {
        updateOrderStatus(job.orderId, "out_for_delivery");
        // Snapshot driver identity onto the order so the customer can see who's delivering
        const driverSnapshot: DriverInfo = {
          name: userProfileRef.current.name || "Phanda Driver",
          vehicleType: userProfileRef.current.vehicleType ?? "motorbike",
          nationalId: userProfileRef.current.nationalId,
          driverType: job.driverType ?? "phanda_network",
        };
        setOrders((prev) => {
          const updated = prev.map((o) =>
            o.id === job.orderId ? { ...o, driverInfo: driverSnapshot } : o
          );
          AsyncStorage.setItem("orders", JSON.stringify(updated));
          return updated;
        });
      }
    },
    [deliveryJobs, updateOrderStatus]
  );

  const updateJobStatus = useCallback(
    (jobId: string, status: "picked_up" | "delivered") => {
      const newJobs = deliveryJobs.map((j) => j.id === jobId ? { ...j, status } : j);
      setDeliveryJobs(newJobs);
      AsyncStorage.setItem("deliveryJobs", JSON.stringify(newJobs));
      const job = deliveryJobs.find((j) => j.id === jobId);
      if (job && status === "delivered") {
        updateOrderStatus(job.orderId, "delivered");
      }
    },
    [deliveryJobs, updateOrderStatus]
  );

  const activeJob = deliveryJobs.find((j) => j.status === "accepted" || j.status === "picked_up") ?? null;

  const getRestaurant = useCallback((id: string) => restaurants.find((r) => r.id === id), [restaurants]);

  const addMenuItem = useCallback((restaurantId: string, item: Omit<MenuItem, "id">) => {
    setRestaurantsState((prev) => {
      const updated = prev.map((r) =>
        r.id === restaurantId
          ? { ...r, menu: [...r.menu, { ...item, id: genId(), available: true }] }
          : r
      );
      AsyncStorage.setItem("restaurants", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateMenuItem = useCallback((restaurantId: string, item: MenuItem) => {
    setRestaurantsState((prev) => {
      const updated = prev.map((r) =>
        r.id === restaurantId
          ? { ...r, menu: r.menu.map((m) => (m.id === item.id ? item : m)) }
          : r
      );
      AsyncStorage.setItem("restaurants", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeMenuItem = useCallback((restaurantId: string, menuItemId: string) => {
    setRestaurantsState((prev) => {
      const updated = prev.map((r) =>
        r.id === restaurantId
          ? { ...r, menu: r.menu.filter((m) => m.id !== menuItemId) }
          : r
      );
      AsyncStorage.setItem("restaurants", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const toggleMenuItemAvailability = useCallback((restaurantId: string, menuItemId: string) => {
    setRestaurantsState((prev) => {
      const updated = prev.map((r) =>
        r.id === restaurantId
          ? { ...r, menu: r.menu.map((m) => m.id === menuItemId ? { ...m, available: m.available === false ? true : false } : m) }
          : r
      );
      AsyncStorage.setItem("restaurants", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const rateOrder = useCallback((orderId: string, rating: OrderRating) => {
    setOrders((prev) => {
      const updated = prev.map((o) => o.id === orderId ? { ...o, rating } : o);
      AsyncStorage.setItem("orders", JSON.stringify(updated));
      return updated;
    });
    setUserProfileState((prev) => {
      const ratedOrders = [...(prev.ratedOrders ?? []), orderId];
      const updated = { ...prev, ratedOrders };
      AsyncStorage.setItem("userProfile", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const setHasSeenOnboarding = useCallback(async (value: boolean) => {
    setHasSeenOnboardingState(value);
    await AsyncStorage.setItem("hasSeenOnboarding", value ? "true" : "false");
  }, []);

  const updateRestaurantProfile = useCallback(
    (restaurantId: string, fields: Partial<Pick<Restaurant, "healthCertNumber" | "lastInspectionDate" | "licenseExpiry" | "cleanlinessScore" | "foodSafetyCert">>) => {
      setRestaurantsState((prev) => {
        const updated = prev.map((r) => r.id === restaurantId ? { ...r, ...fields } : r);
        AsyncStorage.setItem("restaurants", JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        role, isLoading, setRole,
        hasSeenOnboarding, setHasSeenOnboarding,
        userProfile, setUserProfile, addSavedAddress, removeSavedAddress,
        restaurants,
        getRestaurant,
        addMenuItem, updateMenuItem, removeMenuItem, toggleMenuItemAvailability, updateRestaurantProfile,
        cart, cartRestaurantId,
        addToCart, removeFromCart, updateQuantity, clearCart,
        cartTotal, cartCount,
        orders, placeOrder, updateOrderStatus, cancelOrder, rateOrder,
        deliveryJobs, acceptJob, updateJobStatus,
        activeJob,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
}
