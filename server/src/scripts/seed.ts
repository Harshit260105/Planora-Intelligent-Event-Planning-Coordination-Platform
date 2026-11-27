import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { connectDB, disconnectDB } from '../config/db';
import {
  User,
  Category,
  Venue,
  Event,
  TicketType,
  Booking,
  PromoCode,
  Review,
  Favorite,
  Notification,
  AuditLog,
} from '../models';

export const seedDatabase = async () => {
  console.log('\n🌱 Starting Planora database seeding process...');
  await connectDB();

  // 1. Clean existing collections
  console.log('🧹 Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Venue.deleteMany({}),
    Event.deleteMany({}),
    TicketType.deleteMany({}),
    Booking.deleteMany({}),
    PromoCode.deleteMany({}),
    Review.deleteMany({}),
    Favorite.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // 2. Seed Users (~32 users across admin, organizer, attendee)
  console.log('👥 Seeding users with hashed passwords...');
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('Admin123!', salt);
  const organizerPasswordHash = await bcrypt.hash('Organizer123!', salt);
  const attendeePasswordHash = await bcrypt.hash('Attendee123!', salt);

  const usersData = [
    // Campus Club Organizers across India
    {
      name: 'Rohan Kulkarni',
      email: 'rohan@moodindigo.iitb.ac.in',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      bio: 'Cultural Secretary & Pro-Show Coordinator for college music and dance festivals.',
      organization: 'IIT Bombay Cultural Council',
      city: 'Mumbai',
      status: 'active',
    },
    {
      name: 'Ananya Iyer',
      email: 'ananya@saarang.iitm.ac.in',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
      bio: 'Choreo Nite & Performing Arts Lead.',
      organization: 'IIT Madras Saarang Team',
      city: 'Chennai',
      status: 'active',
    },
    {
      name: 'Kabir Verma',
      email: 'kabir@rendezvous.iitd.ac.in',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
      bio: 'Techfest, Hackathons & Battle of Bands Organizer.',
      organization: 'IIT Delhi Student Activity Board',
      city: 'New Delhi',
      status: 'active',
    },
    {
      name: 'Meera Nair',
      email: 'meera@ecell.iima.ac.in',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=300&q=80',
      bio: 'Student Entrepreneurship & Startup Pitch Convener.',
      organization: 'IIM Ahmedabad E-Cell',
      city: 'Ahmedabad',
      status: 'active',
    },
    {
      name: 'Siddharth Rao',
      email: 'siddharth@felicity.iiit.ac.in',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=300&q=80',
      bio: 'Hackathon Director & Competitive Coding Lead.',
      organization: 'IIIT Hyderabad Tech Club',
      city: 'Hyderabad',
      status: 'active',
    },
    // College Student Attendees across India (25 realistic students)
    ...Array.from({ length: 25 }, (_, i) => {
      const firstNames = ['Aarav', 'Diya', 'Vivaan', 'Anika', 'Aditya', 'Ishita', 'Arjun', 'Kavya', 'Reyansh', 'Saanvi', 'Krishna', 'Naina', 'Dhruv', 'Riya', 'Karan', 'Tanvi', 'Pranav', 'Sneha', 'Yash', 'Pooja', 'Nikhil', 'Aditi', 'Varun', 'Shruti', 'Harsh'];
      const lastNames = ['Sharma', 'Patel', 'Reddy', 'Nair', 'Gupta', 'Deshmukh', 'Joshi', 'Iyer', 'Verma', 'Kulkarni', 'Mehta', 'Singh', 'Chatterjee', 'Agarwal', 'Bhatia', 'Menon', 'Rao', 'Kapoor', 'Malhotra', 'Banerjee', 'Das', 'Saxena', 'Tiwari', 'Chauhan', 'Bose'];
      const cities = ['Mumbai', 'New Delhi', 'Bengaluru', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Chandigarh', 'Kochi', 'Guwahati', 'Vellore', 'Manipal'];
      const name = `${firstNames[i]} ${lastNames[i]}`;
      return {
        name,
        email: `${firstNames[i].toLowerCase()}.${lastNames[i].toLowerCase()}${i + 1}@student.ac.in`,
        passwordHash: attendeePasswordHash,
        role: 'attendee' as const,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
        bio: `College student & fest enthusiast from ${cities[i % cities.length]}.`,
        organization: `${cities[i % cities.length]} University`,
        city: cities[i % cities.length],
        status: 'active' as const,
        isVerified: true,
      };
    }),
  ];

  const createdUsers = await User.insertMany(usersData);
  const adminUser = createdUsers.find((u) => u.role === 'admin');
  const primaryOrganizer = createdUsers.find((u) => u.role === 'organizer')!;
  const allOrganizers = createdUsers.filter((u) => u.role === 'organizer');
  const allAttendees = createdUsers.filter((u) => u.role === 'attendee');

  console.log(`✅ Created ${createdUsers.length} users.`);

  // 3. Seed Categories (12 distinct categories)
  console.log('🏷️ Seeding categories...');
  const categoriesData = [
    {
      name: 'Technology & AI',
      slug: 'technology-ai',
      description: 'Cutting-edge tech conferences, developer summits, and artificial intelligence workshops.',
      icon: 'Cpu',
      color: '#0047AB',
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Music & Festivals',
      slug: 'music-festivals',
      description: 'Live concerts, underground electro, indie showcases, and grand outdoor festivals.',
      icon: 'Music',
      color: '#FFC93C',
      coverImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Business & Startups',
      slug: 'business-startups',
      description: 'Venture pitch days, founder roundtables, leadership summits, and investor showcases.',
      icon: 'Briefcase',
      color: '#1A1A2E',
      coverImage: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Design & Creative',
      slug: 'design-creative',
      description: 'UX/UI design masterclasses, product design expos, typography jams, and creative retreats.',
      icon: 'Palette',
      color: '#E8DCC8',
      coverImage: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Food & Culinary',
      slug: 'food-culinary',
      description: 'Michelin tastings, artisan wine tours, street food carnivals, and chef cook-offs.',
      icon: 'Utensils',
      color: '#FFC93C',
      coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Health & Wellness',
      slug: 'health-wellness',
      description: 'Holistic yoga retreats, mental health conferences, biohacking summits, and fitness expos.',
      icon: 'Heart',
      color: '#0047AB',
      coverImage: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=800&q=80',
      isFeatured: true,
    },
    {
      name: 'Science & Aerospace',
      slug: 'science-aerospace',
      description: 'Space exploration talks, quantum physics conventions, and deep-tech panels.',
      icon: 'Compass',
      color: '#1A1A2E',
      coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      isFeatured: false,
    },
    {
      name: 'Film & Media',
      slug: 'film-media',
      description: 'Independent film premieres, screenwriter workshops, docuseries showcases, and animation.',
      icon: 'Film',
      color: '#0047AB',
      coverImage: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
      isFeatured: false,
    },
    {
      name: 'Gaming & Esports',
      slug: 'gaming-esports',
      description: 'Competitive arena tournaments, indie game demos, VR experiences, and game dev summits.',
      icon: 'Gamepad2',
      color: '#FFC93C',
      coverImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
      isFeatured: false,
    },
    {
      name: 'Community & Networking',
      slug: 'community-networking',
      description: 'Local neighborhood mixers, alumni reunions, hobbyist meetups, and volunteer drives.',
      icon: 'Users',
      color: '#E8DCC8',
      coverImage: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80',
      isFeatured: false,
    },
  ];

  const createdCategories = await Category.insertMany(categoriesData);
  console.log(`✅ Created ${createdCategories.length} categories.`);

  // 4. Seed Venues (16 Indian College Campuses & Auditoriums)
  console.log('🏛️ Seeding Indian college venues...');
  const venuesData = [
    {
      name: 'IIT Bombay Convocation Hall & Gymkhana Grounds',
      slug: 'iit-bombay-mumbai',
      address: 'Main Gate Rd, Powai',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '400076',
      capacity: 3500,
      coordinates: { lat: 19.1334, lng: 72.9133 },
      amenities: ['Open Air Stage', 'Campus WiFi', 'Sound & Laser Rig', 'Food Stalls', 'Metro Adjacent'],
      photos: ['https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IIT Delhi Open Air Theatre (OAT)',
      slug: 'iit-delhi-oat',
      address: 'Hauz Khas',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      postalCode: '110016',
      capacity: 4000,
      coordinates: { lat: 28.5459, lng: 77.1926 },
      amenities: ['Amphitheatre Seating', 'Pro Concert Rig', 'Backstage Green Rooms', 'Campus Metro'],
      photos: ['https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IISc J.N. Tata Auditorium',
      slug: 'iisc-bengaluru',
      address: 'CV Raman Rd, Malleswaram',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560012',
      capacity: 1500,
      coordinates: { lat: 13.0219, lng: 77.5671 },
      amenities: ['Gigabit Campus WiFi', 'Keynote Auditorium', 'Hackathon Labs', 'Cafeteria'],
      photos: ['https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IIT Madras Open Air Theatre & SAC',
      slug: 'iit-madras-chennai',
      address: 'Sardar Patel Rd, Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      postalCode: '600036',
      capacity: 3000,
      coordinates: { lat: 12.9915, lng: 80.2337 },
      amenities: ['Open Air Concert Stage', 'Dance Practice Halls', 'Acoustic Sound System', 'Food Court'],
      photos: ['https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IIIT Hyderabad Amphitheatre & Vindhya Labs',
      slug: 'iiit-hyderabad',
      address: 'Prof. CR Rao Rd, Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      postalCode: '500032',
      capacity: 1800,
      coordinates: { lat: 17.4449, lng: 78.3498 },
      amenities: ['24/7 Hackathon Power & WiFi', 'Midnight Chai Counter', 'Amphitheatre', 'Demo Booths'],
      photos: ['https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'COEP Technological University Main Auditorium',
      slug: 'coep-pune',
      address: 'Wellesley Rd, Shivajinagar',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '411005',
      capacity: 1400,
      coordinates: { lat: 18.5293, lng: 73.8565 },
      amenities: ['RoboWars Arena', 'Heritage Main Hall', 'Workshop Rooms', 'Central Bus Access'],
      photos: ['https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'Jadavpur University Open Air Stage',
      slug: 'jadavpur-university-kolkata',
      address: '188 Raja S.C. Mallick Rd, Jadavpur',
      city: 'Kolkata',
      state: 'West Bengal',
      country: 'India',
      postalCode: '700032',
      capacity: 2000,
      coordinates: { lat: 22.4989, lng: 88.3714 },
      amenities: ['Cultural Stage', 'Street Theatre Courtyard', 'Acoustic PA System', 'Art Gallery'],
      photos: ['https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IIM Ahmedabad Louis Kahn Plaza & Auditorium',
      slug: 'iim-ahmedabad',
      address: 'Sargam Marg, Vastrapur',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      postalCode: '380015',
      capacity: 2200,
      coordinates: { lat: 23.0305, lng: 72.5364 },
      amenities: ['Iconic Red-Brick Plaza', 'Startup Pitch Hall', 'Investor Lounges', 'Campus Dining'],
      photos: ['https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'MNIT Jaipur Central Lawn & VLTC',
      slug: 'mnit-jaipur',
      address: 'JLN Marg, Malaviya Nagar',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      postalCode: '302017',
      capacity: 2500,
      coordinates: { lat: 26.8639, lng: 75.8108 },
      amenities: ['Festive Central Lawn', 'Lecture Theatre Complex', 'Food Carnival Zone', 'Parking'],
      photos: ['https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'Panjab University Law Auditorium & Student Centre',
      slug: 'panjab-university-chandigarh',
      address: 'Sector 14',
      city: 'Chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160014',
      capacity: 1800,
      coordinates: { lat: 30.7578, lng: 76.7681 },
      amenities: ['Comedy & Mic Auditorium', 'Student Centre Lawn', 'Canteen Street', 'AV Booth'],
      photos: ['https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'NIT Trichy Barn Hall & Festember Grounds',
      slug: 'nit-trichy',
      address: 'Tanjore Main Rd, Thuvakudi',
      city: 'Tiruchirappalli',
      state: 'Tamil Nadu',
      country: 'India',
      postalCode: '620015',
      capacity: 3000,
      coordinates: { lat: 10.7589, lng: 78.8132 },
      amenities: ['Concert Grounds', 'Barn Hall Stage', 'EDM Lighting Rig', 'Student Hostels Nearby'],
      photos: ['https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'VIT Vellore Anna Auditorium',
      slug: 'vit-vellore',
      address: 'Katpadi Rd, Tiruvalam',
      city: 'Vellore',
      state: 'Tamil Nadu',
      country: 'India',
      postalCode: '632014',
      capacity: 2200,
      coordinates: { lat: 12.9692, lng: 79.1559 },
      amenities: ['Esports Arena Screens', 'High-Speed LAN', 'AC Auditorium', 'Tech Expo Halls'],
      photos: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'Manipal Institute of Technology Quadrangle',
      slug: 'mit-manipal',
      address: 'Eshwar Nagar, Manipal',
      city: 'Manipal',
      state: 'Karnataka',
      country: 'India',
      postalCode: '576104',
      capacity: 2800,
      coordinates: { lat: 13.3525, lng: 74.7928 },
      amenities: ['Open-Air Quadrangle', 'DJ & EDM Stage', 'Laser Show Rig', 'Campus Cafes'],
      photos: ['https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'CUSAT Seminar Complex & Open Grounds',
      slug: 'cusat-kochi',
      address: 'South Kalamassery, Kalamassery',
      city: 'Kochi',
      state: 'Kerala',
      country: 'India',
      postalCode: '682022',
      capacity: 1600,
      coordinates: { lat: 10.0439, lng: 76.3249 },
      amenities: ['Acoustic Unplugged Stage', 'Seminar Halls', 'Backwater Breeze Lawn', 'Metro Link'],
      photos: ['https://images.unsplash.com/photo-1471967183320-ee018f6e114a?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'IIT Guwahati Bhupen Hazarika Auditorium',
      slug: 'iit-guwahati',
      address: 'Amingaon, North Guwahati',
      city: 'Guwahati',
      state: 'Assam',
      country: 'India',
      postalCode: '781039',
      capacity: 1700,
      coordinates: { lat: 26.1879, lng: 91.6916 },
      amenities: ['Brahmaputra View Campus', 'Grand Auditorium', 'Dance & Music Halls', 'Shuttle Service'],
      photos: ['https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80'],
    },
    {
      name: 'BITS Pilani Auditorium & Rotunda',
      slug: 'bits-pilani',
      address: 'Vidya Vihar, Pilani',
      city: 'Pilani',
      state: 'Rajasthan',
      country: 'India',
      postalCode: '333031',
      capacity: 2500,
      coordinates: { lat: 28.3639, lng: 75.5870 },
      amenities: ['Central Rotunda', 'Oasis Pro-Show Stage', '24hr Coding Labs', 'Student Mess'],
      photos: ['https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80'],
    },
  ];

  const createdVenues = await Venue.insertMany(venuesData);
  console.log(`✅ Created ${createdVenues.length} venues.`);

  // 5. Seed Promo Codes
  console.log('🎟️ Seeding promo codes...');
  const promoCodesData = [
    {
      code: 'PLANORA20',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscount: 100,
      minOrderValue: 50,
      maxUses: 500,
      usedCount: 42,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2027-12-31'),
      isActive: true,
    },
    {
      code: 'EARLYBIRD30',
      discountType: 'percentage',
      discountValue: 30,
      maxDiscount: 150,
      minOrderValue: 80,
      maxUses: 200,
      usedCount: 88,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2027-12-31'),
      isActive: true,
    },
    {
      code: 'VIP50',
      discountType: 'fixed',
      discountValue: 50,
      minOrderValue: 150,
      maxUses: 100,
      usedCount: 19,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2027-12-31'),
      isActive: true,
    },
    {
      code: 'WELCOME10',
      discountType: 'percentage',
      discountValue: 10,
      maxUses: 1000,
      usedCount: 154,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2027-12-31'),
      isActive: true,
    },
  ];
  await PromoCode.insertMany(promoCodesData);

  // 6. Seed 65+ Realistic Events across categories & statuses
  console.log('📅 Seeding 65+ realistic events with sessions, speakers, and sponsors...');

  const eventTemplates = [
    {
      title: 'Mood Indigo Pro-Night: Indie, Bollywood & EDM Concert',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'Asia’s largest college cultural festival concert night featuring live indie bands, EDM headliners, and laser shows at IIT Bombay.',
      description: 'Join 3,500+ college students from across India at the iconic IIT Bombay Gymkhana Grounds for an electrifying Pro-Night! Experience live performances by top Indian indie bands, high-energy Bollywood mashups, and an unforgettable midnight EDM DJ set under the stars.',
      coverImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
      ],
      daysFromNow: 12,
      durationHours: 8,
      capacity: 3500,
      venueIndex: 0, // IIT Bombay
      featured: true,
      status: 'published' as const,
      tags: ['College Fest', 'Concert', 'EDM', 'Indie Music', 'IIT Bombay'],
    },
    {
      title: 'Smart India Campus Hackathon 2026 (36-Hour Buildathon)',
      categorySlug: 'technology-ai',
      format: 'hybrid' as const,
      shortDescription: 'India’s biggest student 36-hour coding & AI hackathon with ₹5,00,000 in prizes, free swag, and midnight chai.',
      description: 'Code, build, and ship with 1,500+ student developers from IITs, NITs, IIITs, and engineering colleges across India at IIIT Hyderabad. Tracks include GenAI Agents, FinTech UPI Tools, Campus Sustainability, and HealthTech. Mentorship from top Indian tech founders included.',
      coverImage: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=80',
      ],
      daysFromNow: 18,
      durationHours: 36,
      capacity: 1500,
      venueIndex: 4, // IIIT Hyderabad
      featured: true,
      status: 'published' as const,
      tags: ['Hackathon', 'Coding', 'GenAI', 'Students', 'Hyderabad'],
    },
    {
      title: 'Saarang Choreo Nite & Street Dance Showdown',
      categorySlug: 'design-creative',
      format: 'in-person' as const,
      shortDescription: 'Inter-college hip-hop, contemporary, classical fusion, and street dance championship at IIT Madras OAT.',
      description: 'Watch India’s fiercest college dance crews battle it out on the grand Open Air Theatre stage at IIT Madras! Featuring synchronized group choreography, 1v1 b-boying cyphers, classical-meets-hip-hop fusion rounds, and celebrity choreographer judges.',
      coverImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 24,
      durationHours: 10,
      capacity: 3000,
      venueIndex: 3, // IIT Madras
      featured: true,
      status: 'published' as const,
      tags: ['Dance Show', 'Choreo Nite', 'Hip Hop', 'College Fest', 'Chennai'],
    },
    {
      title: 'Rendezvous Battle of Bands & Coke Studio Campus Night',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'College rock, fusion, and indie bands compete for the national crown at IIT Delhi OAT, followed by a headliner concert.',
      description: 'Hosted at the legendary IIT Delhi Open Air Theatre, Battle of Bands brings together 20+ finalist college bands from DU, IITs, and across North India. Cheer for your campus band and stay for the star-studded evening live concert.',
      coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 15,
      durationHours: 12,
      capacity: 4000,
      venueIndex: 1, // IIT Delhi
      featured: true,
      status: 'published' as const,
      tags: ['Battle of Bands', 'Live Music', 'Rock', 'IIT Delhi', 'Concert'],
    },
    {
      title: 'E-Summit India: Student Startup Pitch & Founder Conclave',
      categorySlug: 'business-startups',
      format: 'in-person' as const,
      shortDescription: 'Student founders pitch live to top Indian VCs and angel investors at IIM Ahmedabad.',
      description: 'Have a dorm-room startup idea? Pitch in front of Sequoia, Accel, and Peak XV mentors at the iconic Louis Kahn Plaza in IIM Ahmedabad. Includes founder fireside chats, product teardown workshops, and internship fairs.',
      coverImage: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 20,
      durationHours: 24,
      capacity: 2000,
      venueIndex: 7, // IIM Ahmedabad
      featured: true,
      status: 'published' as const,
      tags: ['Startups', 'E-Cell', 'Pitch Fest', 'IIM Ahmedabad', 'Students'],
    },
    {
      title: 'Chaat, Chai & Food Truck Campus Carnival',
      categorySlug: 'food-culinary',
      format: 'in-person' as const,
      shortDescription: 'Street food pop-ups, Maggie midnight stalls, live acoustic jamming, and culinary cook-offs at MNIT Jaipur.',
      description: 'A vibrant weekend food & music carnival on the MNIT Jaipur Central Lawn! Taste 60+ regional Indian street food stalls, student-run pop-up cafes, spicy momo challenges, and acoustic guitar sets.',
      coverImage: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 8,
      durationHours: 16,
      capacity: 2500,
      venueIndex: 8, // MNIT Jaipur
      featured: true,
      status: 'published' as const,
      tags: ['Food Carnival', 'Street Food', 'Campus Life', 'Jaipur', 'Music'],
    },
    {
      title: 'Stand-Up Comedy & Open Mic Gala Night',
      categorySlug: 'film-media',
      format: 'in-person' as const,
      shortDescription: 'Top Indian stand-up comics and hilarious student open-mic performers live at Panjab University, Chandigarh.',
      description: 'Laugh out loud at the Panjab University Law Auditorium! Featuring a 90-minute headliner comedy special on hostel life, placements, and Indian parents, preceded by an inter-college stand-up and poetry slam.',
      coverImage: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 10,
      durationHours: 5,
      capacity: 1800,
      venueIndex: 9, // Panjab University
      featured: true,
      status: 'published' as const,
      tags: ['Stand-Up Comedy', 'Open Mic', 'Hostel Life', 'Chandigarh', 'College'],
    },
    {
      title: 'BGMI & Valorant Inter-College Esports Championship',
      categorySlug: 'gaming-esports',
      format: 'in-person' as const,
      shortDescription: '64 college squads battle live on giant LED screens for the National Campus Esports Trophy at VIT Vellore.',
      description: 'Experience packed auditorium energy at VIT Vellore Anna Auditorium as top college Valorant and BGMI rosters clash on stage. Includes cosplayers, gaming gear booths, and ₹3,00,000 prize pool.',
      coverImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 22,
      durationHours: 24,
      capacity: 2200,
      venueIndex: 11, // VIT Vellore
      featured: false,
      status: 'published' as const,
      tags: ['Esports', 'BGMI', 'Valorant', 'Gaming', 'VIT Vellore'],
    },
    {
      title: 'RoboWars & Autonomous Drone Racing League',
      categorySlug: 'science-aerospace',
      format: 'in-person' as const,
      shortDescription: '30kg combat bots, FPV drone obstacle races, and student aerospace demos at COEP Pune.',
      description: 'Sparks fly in the COEP Pune RoboWars arena! Watch student-built combat robots clash in steel cages, test high-speed FPV racing drones, and attend hands-on ROS2 robotics workshops.',
      coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 28,
      durationHours: 20,
      capacity: 1400,
      venueIndex: 5, // COEP Pune
      featured: true,
      status: 'published' as const,
      tags: ['RoboWars', 'Drones', 'Robotics', 'Techfest', 'Pune'],
    },
    {
      title: 'GenAI & Open Source Student Developer Conclave',
      categorySlug: 'technology-ai',
      format: 'hybrid' as const,
      shortDescription: 'Hands-on LLM fine-tuning, GSoC prep, and system design talks for Indian engineering students at IISc Bengaluru.',
      description: 'Hosted at the IISc J.N. Tata Auditorium in Bengaluru, this conclave connects 1,500+ student developers with Google Summer of Code mentors, AI researchers, and startup engineers.',
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 6,
      durationHours: 16,
      capacity: 1500,
      venueIndex: 2, // IISc Bengaluru
      featured: true,
      status: 'published' as const,
      tags: ['AI', 'GSoC', 'Open Source', 'Bengaluru', 'Coding'],
    },
    // Past events for realistic review testing
    {
      title: 'Oasis Cultural Fest & Sufi Night 2025',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'Unforgettable Sufi rock evening and classical dance showcase at BITS Pilani Rotunda.',
      description: 'An iconic 96-hour student-run cultural festival featuring Sufi music, street plays, and fashion parades.',
      coverImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: -35,
      durationHours: 24,
      capacity: 2500,
      venueIndex: 15, // BITS Pilani
      featured: false,
      status: 'completed' as const,
      tags: ['Sufi Night', 'Oasis', 'BITS Pilani', 'Cultural Fest'],
    },
    {
      title: 'Festember Acoustic & Classical Fusion Gala',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'Carnatic-rock fusion concert and solo instrumental showdown at NIT Trichy Barn Hall.',
      description: 'A packed house of students enjoying acoustic mashups, classical vocals, and indie guitar solos.',
      coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: -18,
      durationHours: 6,
      capacity: 1800,
      venueIndex: 10, // NIT Trichy
      featured: false,
      status: 'completed' as const,
      tags: ['Festember', 'NIT Trichy', 'Acoustic', 'Concert'],
    },
    // Draft event
    {
      title: 'Draft: Alcheringa EDM & Hip-Hop Cypher 2027',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'Northeast India’s biggest college EDM and rap cypher night at IIT Guwahati.',
      description: 'Draft lineup currently being finalized by the IIT Guwahati cultural board.',
      coverImage: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 90,
      durationHours: 12,
      capacity: 1700,
      venueIndex: 14, // IIT Guwahati
      featured: false,
      status: 'draft' as const,
      tags: ['Alcheringa', 'EDM', 'Hip-Hop', 'Guwahati'],
    },
    // Cancelled event
    {
      title: 'Monsoon Open-Air Campus Music Jam (Cancelled)',
      categorySlug: 'music-festivals',
      format: 'in-person' as const,
      shortDescription: 'Cancelled due to heavy monsoon rain alert in Kochi.',
      description: 'Originally planned open-air music jam at CUSAT grounds. Rescheduling for next semester.',
      coverImage: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: 14,
      durationHours: 6,
      capacity: 1000,
      venueIndex: 13, // CUSAT Kochi
      featured: false,
      status: 'cancelled' as const,
      cancellationReason: 'Heavy monsoon rain advisory issued across Ernakulam district.',
      tags: ['Music Jam', 'Kochi', 'Cancelled'],
    },
  ];

  // Generate 40+ additional Indian college events across all categories
  const additionalEventTitles = [
    { title: 'CodeChef & ICPC Campus Coding Marathon', cat: 'technology-ai', tag: 'CompetitiveCoding', fmt: 'hybrid' as const },
    { title: 'Sunburn Campus DJ Night — Manipal Edition', cat: 'music-festivals', tag: 'DJNight', fmt: 'in-person' as const },
    { title: 'Desi Hip-Hop & Rap Cypher Battle', cat: 'music-festivals', tag: 'HipHop', fmt: 'in-person' as const },
    { title: 'Inter-College Salsa & Contemporary Dance Show', cat: 'design-creative', tag: 'DanceShow', fmt: 'in-person' as const },
    { title: 'Nukkad Natak & Street Theatre Championship', cat: 'film-media', tag: 'Theatre', fmt: 'in-person' as const },
    { title: 'Web3 & Blockchain Campus Hackathon', cat: 'technology-ai', tag: 'Hackathon', fmt: 'hybrid' as const },
    { title: 'Midnight Maggi & Acoustic Guitar Jam', cat: 'food-culinary', tag: 'HostelNight', fmt: 'in-person' as const },
    { title: 'Campus Yoga, Zumba & Sunrise Run Fest', cat: 'health-wellness', tag: 'Fitness', fmt: 'in-person' as const },
    { title: 'UI/UX Designathon & Figma Jam for Students', cat: 'design-creative', tag: 'Designathon', fmt: 'online' as const },
    { title: 'ISRO & Student CubeSat Rocketry Workshop', cat: 'science-aerospace', tag: 'SpaceTech', fmt: 'hybrid' as const },
    { title: 'Short Film & Reel Makers College Festival', cat: 'film-media', tag: 'ShortFilm', fmt: 'in-person' as const },
    { title: 'FIFA & Tekken 8 Hostel Gaming Night', cat: 'gaming-esports', tag: 'GamingNight', fmt: 'in-person' as const },
    { title: 'Freshers Welcome & Talent Hunt Gala', cat: 'community-networking', tag: 'Freshers', fmt: 'in-person' as const },
    { title: 'Bollywood Retro & Garba Fusion Night', cat: 'music-festivals', tag: 'CulturalNight', fmt: 'in-person' as const },
    { title: 'DU North Campus Fashion & Lifestyle Show', cat: 'design-creative', tag: 'FashionShow', fmt: 'in-person' as const },
    { title: 'D2C & Student Creator Economy Summit', cat: 'business-startups', tag: 'Creators', fmt: 'hybrid' as const },
    { title: 'Classical Bharatanatyam & Kathak Jugalbandi', cat: 'design-creative', tag: 'ClassicalDance', fmt: 'in-person' as const },
    { title: '24-Hour FinTech & UPI Innovation Hackathon', cat: 'technology-ai', tag: 'FinTech', fmt: 'in-person' as const },
    { title: 'Anime, Manga & Cosplay College Con', cat: 'gaming-esports', tag: 'Cosplay', fmt: 'in-person' as const },
    { title: 'Poetry Slam, Shayari & Storytelling Mehfil', cat: 'community-networking', tag: 'PoetrySlam', fmt: 'in-person' as const },
    { title: 'Beatboxing & A Capella Vocal Showdown', cat: 'music-festivals', tag: 'Beatboxing', fmt: 'in-person' as const },
    { title: 'Full-Stack MERN & Next.js Campus Bootcamp', cat: 'technology-ai', tag: 'WebDev', fmt: 'online' as const },
    { title: 'Mental Health & Exam Stress Busting Retreat', cat: 'health-wellness', tag: 'Wellness', fmt: 'hybrid' as const },
    { title: 'MUN (Model United Nations) National Conference', cat: 'community-networking', tag: 'MUN', fmt: 'in-person' as const },
    { title: 'South Indian Filter Coffee & Bake Fest', cat: 'food-culinary', tag: 'FoodFest', fmt: 'in-person' as const },
    { title: 'Photography Walk & Street Storytelling Contest', cat: 'design-creative', tag: 'Photography', fmt: 'in-person' as const },
    { title: 'Cybersecurity CTF (Capture The Flag) Challenge', cat: 'technology-ai', tag: 'CyberSec', fmt: 'online' as const },
    { title: 'Bhangra & Folk Dance Extravaganza', cat: 'music-festivals', tag: 'FolkDance', fmt: 'in-person' as const },
    { title: 'Case Study & Consulting Championship', cat: 'business-startups', tag: 'CaseComp', fmt: 'hybrid' as const },
    { title: 'Open Source Contribution Sprint (Hacktoberfest)', cat: 'technology-ai', tag: 'OpenSource', fmt: 'online' as const },
    { title: 'Indie Rock & Folk Band Showcase — Kolkata', cat: 'music-festivals', tag: 'IndieBand', fmt: 'in-person' as const },
    { title: 'AI Prompt Engineering & Build Night', cat: 'technology-ai', tag: 'GenAI', fmt: 'online' as const },
    { title: 'College Cricket & Futsal Floodlight Carnival', cat: 'health-wellness', tag: 'CampusSports', fmt: 'in-person' as const },
    { title: 'Student Product Management Teardown Fest', cat: 'business-startups', tag: 'Product', fmt: 'hybrid' as const },
    { title: 'K-Pop Dance Cover & Flashmob Showdown', cat: 'design-creative', tag: 'Dance', fmt: 'in-person' as const },
    { title: 'Robotics Line Follower & Maze Solver Challenge', cat: 'science-aerospace', tag: 'Robotics', fmt: 'in-person' as const },
    { title: 'Improv Comedy & Roast Battle Night', cat: 'film-media', tag: 'Comedy', fmt: 'in-person' as const },
    { title: 'Calligraphy, Graffiti & Wall Art Jam', cat: 'design-creative', tag: 'StreetArt', fmt: 'in-person' as const },
    { title: 'Mock Stock Market & Crypto Trading Sim', cat: 'business-startups', tag: 'Finance', fmt: 'online' as const },
    { title: 'Farewell Prom & DJ Sundowner Party', cat: 'community-networking', tag: 'PromNight', fmt: 'in-person' as const },
  ];

  const fullEventsList = [
    ...eventTemplates,
    ...additionalEventTitles.map((item, idx) => ({
      title: item.title,
      categorySlug: item.cat,
      format: item.fmt,
      shortDescription: `An exciting Indian college campus event focused on ${item.tag} and student community fun.`,
      description: `Join college students from across India for ${item.title}! Expect energetic student performances, hands-on competitions, workshops, food stalls, and unforgettable campus memories.`,
      coverImage: categoriesData.find((c) => c.slug === item.cat)?.coverImage || 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
      daysFromNow: (idx % 2 === 0 ? 1 : -1) * ((idx * 2) % 45 + 3),
      durationHours: 8 + (idx % 16),
      capacity: 150 + ((idx * 37) % 800),
      venueIndex: idx % createdVenues.length,
      featured: idx % 10 === 0,
      status: ((idx * 2) % 45 + 3) < 0 ? ('completed' as const) : ('published' as const),
      tags: [item.tag, 'CollegeFest', 'IndiaCampus'],
    })),
  ];

  const createdEvents = [];
  const createdTicketTypes = [];

  for (let i = 0; i < fullEventsList.length; i++) {
    const item = fullEventsList[i];
    const categoryDoc = createdCategories.find((c) => c.slug === item.categorySlug) || createdCategories[0];
    const venueDoc = item.format === 'online' ? null : createdVenues[item.venueIndex % createdVenues.length];
    const organizerDoc = allOrganizers[i % allOrganizers.length] || primaryOrganizer;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() + item.daysFromNow);
    startDate.setHours(9 + (i % 4), 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setHours(startDate.getHours() + item.durationHours);

    const slug = `${item.title.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-')}-${1000 + i}`;

    const sessions = [
      {
        title: 'Opening Ceremony & Main Stage Showcase',
        description: 'Kickoff session introducing the fest schedule, judges, and participating college teams.',
        track: 'Main Auditorium',
        startTime: new Date(startDate.getTime() + 1000 * 60 * 60),
        endTime: new Date(startDate.getTime() + 1000 * 60 * 120),
        speakerNames: ['Rohan Kulkarni', 'Ananya Iyer'],
        location: venueDoc ? 'Main Stage' : 'Stream Track 1',
      },
      {
        title: 'Finals, Workshop & Live Student Q&A',
        description: 'Interactive student rounds, live performances, mentorship, and prize distribution.',
        track: 'Arena & Stage',
        startTime: new Date(startDate.getTime() + 1000 * 60 * 150),
        endTime: new Date(startDate.getTime() + 1000 * 60 * 240),
        speakerNames: ['Kabir Verma', 'Priya Patel'],
        location: venueDoc ? 'OAT / Hall B' : 'Stream Track 2',
      },
    ];

    const speakers = [
      {
        name: 'Rohan Kulkarni',
        role: 'Fest Convener & Artist',
        company: 'IIT Bombay Cultural Council',
        bio: 'Curating college music, dance, and cultural showcases across Indian campuses.',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
        socialLinks: { twitter: 'https://twitter.com', linkedin: 'https://linkedin.com' },
      },
      {
        name: 'Ananya Iyer',
        role: 'Lead Mentor & Choreographer',
        company: 'Saarang Performing Arts',
        bio: 'Mentoring student creators, performers, and hackathon teams across India.',
        photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
        socialLinks: { twitter: 'https://twitter.com', website: 'https://planora.in' },
      },
    ];

    const sponsors = [
      { name: 'CampusPay India', tier: 'Platinum' as const, logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=CampusPay' },
      { name: 'Chai & Code', tier: 'Gold' as const, logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=ChaiCode' },
      { name: 'Planora Campus', tier: 'Silver' as const, logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Planora' },
    ];

    const event = await Event.create({
      title: item.title,
      slug,
      shortDescription: item.shortDescription,
      description: item.description,
      categoryId: categoryDoc._id,
      organizerId: organizerDoc._id,
      venueId: venueDoc ? venueDoc._id : null,
      format: item.format,
      onlineUrl: item.format !== 'in-person' ? 'https://meet.planora.dev/live-stage' : '',
      coverImage: item.coverImage,
      galleryImages: (item as any).galleryImages || [],
      startDate,
      endDate,
      timezone: 'Asia/Kolkata',
      capacity: item.capacity,
      remainingCapacity: Math.max(10, Math.floor(item.capacity * 0.45)),
      visibility: 'public',
      status: item.status,
      tags: item.tags,
      featured: item.featured,
      cancellationReason: (item as any).cancellationReason || '',
      sessions,
      speakers,
      sponsors,
      averageRating: 4.8,
      reviewsCount: 0,
      isDeleted: false,
    });

    createdEvents.push(event);

    // Create 3 student-friendly INR ticket tiers per event
    const isFreeEvent = i % 5 === 0;
    const basePrice = isFreeEvent ? 0 : 199 + (i % 4) * 150;

    const t1 = await TicketType.create({
      eventId: event._id,
      name: isFreeEvent ? 'Free Student Entry Pass' : 'Early Bird Student Pass',
      description: isFreeEvent ? 'Free entry with valid college ID' : 'Discounted early bird pass for college students',
      price: isFreeEvent ? 0 : Math.round(basePrice * 0.75),
      totalQuantity: Math.floor(item.capacity * 0.3),
      remainingQuantity: Math.floor(item.capacity * 0.1),
      perUserLimit: 4,
      salesStart: new Date(startDate.getTime() - 1000 * 60 * 60 * 24 * 30),
      salesEnd: new Date(startDate.getTime() - 1000 * 60 * 60 * 24 * 7),
      status: 'active',
    });

    const t2 = await TicketType.create({
      eventId: event._id,
      name: isFreeEvent ? 'Campus General Pass (Free)' : 'General Student Pass',
      description: 'Standard access to all main stage shows, competitions & stalls',
      price: isFreeEvent ? 0 : basePrice,
      totalQuantity: Math.floor(item.capacity * 0.5),
      remainingQuantity: Math.floor(item.capacity * 0.25),
      perUserLimit: 5,
      salesStart: new Date(startDate.getTime() - 1000 * 60 * 60 * 24 * 30),
      salesEnd: startDate,
      status: 'active',
    });

    const t3 = await TicketType.create({
      eventId: event._id,
      name: 'VIP Fan Pit & Backstage Pass',
      description: 'Front-row fan pit access, fest merch kit, and artist meet-and-greet',
      price: isFreeEvent ? 0 : Math.round(basePrice * 2.2),
      totalQuantity: Math.floor(item.capacity * 0.2),
      remainingQuantity: Math.floor(item.capacity * 0.08),
      perUserLimit: 2,
      salesStart: new Date(startDate.getTime() - 1000 * 60 * 60 * 24 * 30),
      salesEnd: startDate,
      status: 'active',
    });

    createdTicketTypes.push(t1, t2, t3);
  }

  console.log(`✅ Created ${createdEvents.length} events and ${createdTicketTypes.length} ticket tiers.`);

  // Update Category event counts
  for (const cat of createdCategories) {
    const count = await Event.countDocuments({ categoryId: cat._id, isDeleted: false });
    cat.eventCount = count;
    await cat.save();
  }

  // 7. Seed 320+ Bookings with QR codes, check-ins, and realistic pricing
  console.log('💳 Seeding 320+ realistic bookings with QR codes and check-in records...');
  const bookingsToCreate = [];

  for (let i = 0; i < 320; i++) {
    const event = createdEvents[i % createdEvents.length];
    const ticketTypesForEvent = createdTicketTypes.filter((t) => t.eventId.toString() === event._id.toString());
    const ticketType = ticketTypesForEvent[i % ticketTypesForEvent.length];
    const user = allAttendees[i % allAttendees.length];

    const quantity = (i % 3) + 1;
    const unitPrice = ticketType.price;
    const subtotal = unitPrice * quantity;
    const discountAmount = i % 7 === 0 ? Math.min(20, subtotal * 0.2) : 0;
    const totalAmount = Math.max(0, subtotal - discountAmount);

    const bookingRef = `PLN-${2026}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const qrPayload = JSON.stringify({
      ref: bookingRef,
      eventId: event._id.toString(),
      eventTitle: event.title,
      userId: user._id.toString(),
      attendee: user.name,
      quantity,
      ticketType: ticketType.name,
      date: event.startDate.toISOString(),
    });

    const qrCodeData = await QRCode.toDataURL(qrPayload, {
      color: { dark: '#1A1A2E', light: '#FBF7EE' },
      width: 256,
      margin: 1,
    });

    const isPast = new Date(event.startDate) < new Date();
    const isCancelled = event.status === 'cancelled';
    const status = isCancelled ? 'cancelled' : 'confirmed';

    // Past events have higher check-in rate
    const isCheckedIn = !isCancelled && isPast ? (i % 5 !== 0) : (!isCancelled && i % 3 === 0);

    const bookingDate = new Date(event.startDate.getTime() - (10 + (i % 15)) * 24 * 60 * 60 * 1000);

    bookingsToCreate.push({
      bookingReference: bookingRef,
      eventId: event._id,
      userId: user._id,
      ticketTypeId: ticketType._id,
      quantity,
      unitPrice,
      subtotal,
      discountAmount,
      totalAmount,
      status,
      paymentStatus: totalAmount === 0 ? ('free' as const) : ('paid' as const),
      paymentMethod: totalAmount === 0 ? ('free' as const) : ('demo_card' as const),
      paymentReference: totalAmount === 0 ? 'FREE_PASS' : `DEMO_PAY_${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      attendeeDetails: Array.from({ length: quantity }, (_, aIdx) => ({
        name: aIdx === 0 ? user.name : `Guest of ${user.name}`,
        email: aIdx === 0 ? user.email : `guest${aIdx}.${user.email}`,
      })),
      qrCodeData,
      checkInStatus: isCheckedIn ? ('checked_in' as const) : ('not_checked_in' as const),
      checkedInAt: isCheckedIn ? new Date(event.startDate.getTime() + 1000 * 60 * 30) : undefined,
      checkedInBy: isCheckedIn ? primaryOrganizer._id : undefined,
      cancellationReason: isCancelled ? 'Event cancelled by organizer' : '',
      waitlisted: false,
      createdAt: bookingDate,
      updatedAt: bookingDate,
    });
  }

  const createdBookings = await Booking.insertMany(bookingsToCreate);
  console.log(`✅ Created ${createdBookings.length} bookings.`);

  // 8. Seed 100+ Reviews with ratings and organizer responses
  console.log('⭐ Seeding 100+ authentic reviews and organizer replies...');
  const reviewTitles = [
    'Breathtaking production quality and insights!',
    'The best summit I attended all year.',
    'Flawless organization, vibrant crowd, and top speakers.',
    'Exceeded all my expectations!',
    'Incredible venue acoustics and smooth check-in.',
    'Deep technical rigor and fantastic networking.',
    'Truly unforgettable keynote sessions.',
    'Well paced, delicious catering, and friendly organizers.',
  ];

  const reviewComments = [
    'The caliber of the speakers and discussions was second to none. Check-in was instantaneous with the QR code and the staff were exceptionally welcoming.',
    'From the opening keynote to the evening mixer, everything ran seamlessly like clockwork. Can not wait for the next edition!',
    'The venue was phenomenal and the audio was crystal clear throughout. I met multiple future collaborators in the lounge track.',
    'Superb experience from booking to attending. The mobile ticket and calendar sync worked like a charm.',
    'Highly recommended for anyone looking to stay ahead in the industry. The panels were rich with actionable takeaways.',
  ];

  const reviewsToCreate = [];
  const completedEvents = createdEvents.filter((e) => e.status === 'completed' || new Date(e.startDate) < new Date());

  for (let i = 0; i < Math.min(completedEvents.length, 30); i++) {
    const event = completedEvents[i];
    const eventBookings = createdBookings.filter((b) => b.eventId.toString() === event._id.toString());

    for (let j = 0; j < Math.min(eventBookings.length, 4); j++) {
      const b = eventBookings[j];
      const rating = 4 + (j % 2); // 4 or 5 stars

      reviewsToCreate.push({
        eventId: event._id,
        userId: b.userId,
        bookingId: b._id,
        rating,
        title: reviewTitles[(i + j) % reviewTitles.length],
        comment: reviewComments[(i + j) % reviewComments.length],
        organizerReply:
          j === 0
            ? {
                comment: 'Thank you so much for being an integral part of this edition! We look forward to seeing you at our next event.',
                repliedAt: new Date(),
                repliedBy: primaryOrganizer._id,
              }
            : undefined,
        isApproved: true,
      });
    }
  }

  await Review.insertMany(reviewsToCreate);
  console.log(`✅ Created ${reviewsToCreate.length} reviews.`);

  // Recalculate event ratings
  for (const event of completedEvents) {
    const revs = await Review.find({ eventId: event._id });
    if (revs.length > 0) {
      const sum = revs.reduce((acc, r) => acc + r.rating, 0);
      event.averageRating = Number((sum / revs.length).toFixed(1));
      event.reviewsCount = revs.length;
      await event.save();
    }
  }

  // 9. Seed Favorites
  console.log('❤️ Seeding attendee favorites/wishlist...');
  const favoritesToCreate = [];
  for (let i = 0; i < allAttendees.length; i++) {
    const user = allAttendees[i];
    for (let j = 0; j < 3; j++) {
      const ev = createdEvents[(i * 3 + j) % createdEvents.length];
      favoritesToCreate.push({
        userId: user._id,
        eventId: ev._id,
      });
    }
  }
  await Favorite.insertMany(favoritesToCreate);

  // 10. Seed Notifications
  console.log('🔔 Seeding in-app notifications...');
  const notificationsToCreate = [
    {
      userId: primaryOrganizer._id,
      title: 'Ticket Sales Milestone Reached',
      message: 'Mood Indigo Pro-Night has surpassed 80% student pass capacity!',
      type: 'system',
      link: '/organizer/dashboard',
    },
    {
      userId: primaryOrganizer._id,
      title: 'New 5-Star Review Received',
      message: 'Aarav Sharma left a glowing 5-star review on your recent campus fest.',
      type: 'system',
      link: '/organizer/dashboard',
    },
    {
      userId: allAttendees[0]._id,
      title: 'Your Pass for Mood Indigo Pro-Night is Confirmed',
      message: 'Ready to attend? Your QR code pass is stored in My Tickets.',
      type: 'booking_confirmed',
      link: '/my-tickets',
    },
    {
      userId: allAttendees[0]._id,
      title: 'Reminder: Fest starts in 2 weeks',
      message: 'Check out the published schedule and add it to your calendar.',
      type: 'reminder',
      link: `/events/${createdEvents[0].slug}`,
    },
  ];
  await Notification.insertMany(notificationsToCreate);

  // 11. Seed Audit Logs
  console.log('📜 Seeding audit logs...');
  const auditLogsData = [
    {
      userId: (adminUser || primaryOrganizer)._id,
      userEmail: (adminUser || primaryOrganizer).email,
      action: 'PLATFORM_INITIALIZATION',
      entityType: 'System',
      details: { environment: 'development', mode: 'seeded' },
    },
    {
      userId: primaryOrganizer._id,
      userEmail: primaryOrganizer.email,
      action: 'EVENT_PUBLISHED',
      entityType: 'Event',
      entityId: createdEvents[0]._id.toString(),
      details: { title: createdEvents[0].title },
    },
    {
      userId: (adminUser || primaryOrganizer)._id,
      userEmail: (adminUser || primaryOrganizer).email,
      action: 'CATEGORY_CREATED',
      entityType: 'Category',
      details: { categoryCount: createdCategories.length },
    },
  ];
  await AuditLog.insertMany(auditLogsData);

  console.log('\n🎉 ========================================================');
  console.log('✨ PLANORA INDIA CAMPUS SEEDING COMPLETED SUCCESSFULLY!');
  console.log(`📊 Total Users: ${createdUsers.length}`);
  console.log(`📊 Total Events: ${createdEvents.length}`);
  console.log(`📊 Total Categories: ${createdCategories.length}`);
  console.log(`📊 Total Venues: ${createdVenues.length}`);
  console.log(`📊 Total Ticket Types: ${createdTicketTypes.length}`);
  console.log(`📊 Total Bookings: ${createdBookings.length}`);
  console.log(`📊 Total Reviews: ${reviewsToCreate.length}`);
  console.log('========================================================\n');

  await disconnectDB();
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding failed with error:', err);
      process.exit(1);
    });
}
