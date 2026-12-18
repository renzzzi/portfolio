// Starting content. The API serves this until something is saved in the admin.
const shot = (file, label, alt) => ({ src: `images/${file}.webp`, label, alt });

export default {
  profile: {
    email: 'renzdavidespiritu2006@gmail.com',
    github: 'https://github.com/renzzzi',
    linkedin: 'https://www.linkedin.com/in/renz-david-espiritu',
    intro: 'I’m a computer science student and web developer in Zamboanga City. I build information systems that solve everyday work problems, and one of them is in use at a company today.',
    aboutLead: 'I’m detail-oriented, I work well on my own, and I like software that makes someone’s workday easier.',
    aboutText: 'I study at Western Mindanao State University and I’m looking for a junior full stack developer role where I can work on real projects and keep growing. I’m also pursuing game development, and I’m especially interested in puzzles.',
    skills: [
      { label: 'I work with', text: 'PHP, Laravel, MySQL, JavaScript, HTML, CSS, Bootstrap, Tailwind CSS, Git and GitHub' },
      { label: 'I can help with', text: 'Web applications, database design, information systems and leading a small team' },
      { label: 'I speak', text: 'Filipino and English' }
    ],
    education: [
      { label: '2024 to 2028 (expected)', text: 'BS Computer Science\nWestern Mindanao State University' },
      { label: '2023 to 2024', text: 'Senior high school, Grade 12\nMaria Clara L. Lobregat National High School' },
      { label: '2022 to 2023', text: 'Computer Programming, Grade 11\nAMA Computer College Zamboanga City' }
    ]
  },

  projects: [
    {
      id: 'collateral-tracking-system', title: 'Collateral Tracking System', featured: true, art: 'gem',
      role: 'Sole developer, Sophia Jewellery Inc.\nInternship, February to June 2026',
      summary: 'A department-wide system that follows the marketing team’s supplies, transactions and collaterals across the country, so everything can be seen in one place.',
      result: 'The company uses it today.', points: [], stack: '', link: '',
      note: 'The system is confidential, so its screens aren’t shown here.', images: []
    },
    {
      id: 'altsbound', title: 'ALTSBOUND', featured: true, art: 'taxi',
      role: 'Lead developer and team leader\n2026, in progress',
      summary: 'A management system for ALTSCOOP, a taxi cooperative. It tracks how the cooperative’s taxis are distributed and rented out.',
      result: 'Being prepared for live use.', points: [], stack: 'Laravel, Tailwind CSS, MySQL', link: '', note: '', images: []
    },
    {
      id: 'office-supply-request-system', title: 'Office Supply Request System', featured: false, art: '',
      role: 'Solo academic project, 2025',
      summary: 'Staff request supplies, a processor prepares and releases them, and an admin oversees it all.', result: '',
      points: ['Releasing a request deducts the stock and logs the change.', 'Dashboards and reports cover request volume and the value of the inventory.', 'Updates are sent on the site and by email.'],
      stack: 'PHP, MySQL, JavaScript', link: 'https://github.com/renzzzi/Office-Supply-Request-System', note: 'Shown with sample data',
      images: [
        shot('supply-processor', 'Processor', 'Supply Desk processor dashboard with request counts and charts'),
        shot('supply-admin', 'Admin', 'Supply Desk admin dashboard with system-wide totals and an activity log'),
        shot('supply-requester', 'Requester', 'Supply Desk requester page listing ongoing supply requests')
      ]
    },
    {
      id: 'badart', title: 'BadArt', featured: false, art: 'cactus',
      role: 'Android game, team of three, 2025',
      summary: 'A social feed where you get a word, draw it badly, and everyone else tries to guess it for points.', result: '',
      points: ['I built the drawing canvas, the color wheel and the leaderboard.', 'I added database transactions so two people can’t both win the same drawing.'],
      stack: 'Kotlin, Android, Firebase', link: 'https://github.com/renzzzi/BadArt', note: 'Illustration of the Android app', images: []
    },
    {
      id: 'fairfare', title: 'FairFare Transportation System', featured: false, art: '',
      role: 'Front-end prototype, team of four, 2025',
      summary: 'A bus booking site for the Philippines, from searching a route to paying for the ticket.', result: '',
      points: ['I built the first version of the admin side, with its charts, records and dark theme.', 'I made the first version of the landing page and improved the login and booking pages.'],
      stack: 'HTML, CSS, JavaScript, Bootstrap', link: 'https://github.com/renzzzi/FairFare-Transportation-System', note: 'Shown with sample data',
      images: [
        shot('fairfare-admin', 'Admin', 'Fair Fare admin dashboard with totals and charts'),
        shot('fairfare-home', 'Landing page', 'Fair Fare landing page with the headline Book Bus Tickets Easily with Fair Fare'),
        shot('fairfare-booking', 'Booking', 'Fair Fare booking page with a trip search form and popular routes')
      ]
    }
  ],

  achievements: [
    { id: 'company-system', title: 'Built a system a company uses', detail: 'Sole developer of the Collateral Tracking System at Sophia Jewellery Inc., with mentoring from the department head.', year: '2026' },
    { id: 'team-lead', title: 'Leading a team for a real client', detail: 'Lead developer and team leader of ALTSBOUND for the ALTSCOOP taxi cooperative.', year: '2026' },
    { id: 'forsure-solutions', title: 'Co-developed a student venture', detail: 'ForSure Solutions helps pickleball courts in Zamboanga City take bookings through Messenger. I lead support and outreach, and I present the pitch. Wadhwani Foundation Ignite program.', year: '2026' },
    { id: 'responsive-web-design', title: 'Responsive Web Design certification', detail: 'freeCodeCamp, about 300 hours of coursework.', year: '2025' },
    { id: 'with-honors', title: 'With Honors', detail: 'Junior high school (Grades 7, 8 and 10) and senior high school (Grade 12).', year: '2024' }
  ]
};
