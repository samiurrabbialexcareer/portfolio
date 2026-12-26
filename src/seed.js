// The content of the original index.html. It is copied into the database the
// first time the server starts; after that, edit it in the admin panel.
const names = (...titles) => titles.map((title) => ({ title }));
const badges = (line, items) => items.map(([title, icon]) => ({ title, icon, line }));

export const seed = {
  settings: {
    name: 'Samiur Rabbi Alex',
    headline: 'CS Graduate · Business Analysis · ERP & Data Analytics',
    status: 'Open to BA roles',
    avatar: '/Samiur%20Rabbi%20Alex%20Img.png',
    location: 'Bangladesh',
    phone: '01878757133',
    phone_dial: '+8801878757133',
    email: 'samiurrabbialex.career@gmail.com',
    resume: '/resume.pdf',
    linkedin: 'https://bd.linkedin.com/in/samiurrabbialex',
    github: '',
    skills_title: 'Core Competences',
    skills_meta: '{count} skills',
    about_lead: 'I am a Computer Science and Engineering graduate with practical experience in business analysis, ERP data preparation, technology operations, and cross-functional coordination.',
    about_body: 'As a Trainee Business Analyst, I supported data organization, structuring, and preparation for ERP system integration and implementation. I bring a strong understanding of business processes, analytical problem-solving, and technology-driven solutions.',
    about_more: 'I have led teams and coordinated stakeholders through university organizations, technical events, and community initiatives.\n\nI am eager to contribute to software development projects through requirement analysis, business process documentation, and collaboration with development and QA teams while building a career in Business Analysis.',
    blog_title: 'Recent Works',
    blog_intro: 'What I am researching, building, and learning.',
    seo_title: 'Samiur Rabbi Alex — Business Analysis, ERP & Data Analytics',
    seo_description: 'Samiur Rabbi Alex, computer science graduate working in business analysis, ERP data preparation and data analytics.',
  },
  collections: {
    sections: [
      { kind: 'about', title: 'About', menu_label: 'About', meta: 'Objective' },
      { kind: 'projects', title: 'Projects & Research', menu_label: 'Projects', body: 'Work in data analytics and machine learning.' },
      { kind: 'posts', title: 'Recent Works', menu_label: 'Recent Works', body: 'Research, tools, and notes on what I am building.' },
      { kind: 'experience', title: 'Professional Experience', menu_label: 'Experience', meta: '2026' },
      { kind: 'leadership', title: 'Leadership & Volunteering', meta: '{count} roles' },
      { kind: 'education', title: 'Education', menu_label: 'Education', meta: 'Academic Background' },
      { kind: 'certifications', title: 'Certification & Training', meta: '{count} courses' },
    ],
    badges: [
      ...badges('1', [['SQL', 'db'], ['Python', 'code'], ['Pandas', 'table'], ['Power BI', 'chart']]),
      ...badges('2', [['Excel', 'table'], ['MySQL', 'db'], ['ERP', 'flow'], ['Matplotlib', 'chart']]),
      ...badges('3', [['Jupyter', 'code'], ['Git', 'branch'], ['GitHub', 'branch'], ['MS Office', 'table']]),
    ],
    metrics: [
      { title: 'Members Led', value: 100, suffix: '+', colour: 'blue' },
      { title: 'Leadership Roles', value: 3, colour: 'green' },
      { title: 'Certifications', value: 2, colour: 'black' },
    ],
    skills: names('Business Analysis', 'Requirement Gathering', 'Products Understanding', 'Communication', 'Leadership',
      'Stakeholder Management', 'MS Office', 'Data Analysis', 'SQL', 'Python', 'Pandas', 'ERP', 'Business Process'),
    pillars: [
      { title: 'Business Analysis', label: '01 · Analysis', colour: 'blue', text: 'Requirement gathering, business processes, and stakeholder management.' },
      { title: 'ERP Data Preparation', label: '02 · Systems', colour: 'green', text: 'Structuring and formatting data for ERP integration and upload.' },
      { title: 'Data Analytics', label: '03 · Data', colour: 'orange', text: 'Data analysis with SQL, Python, and Pandas.' },
    ],
    projects: [
      {
        title: 'Pizza Sales Analytics Project', kind: 'Data analytics project', colour: 'green', stack: 'MySQL · Python',
        summary: 'Analyzes pizza sales data with SQL and Python to uncover insights on customer behavior, product performance, sales trends, and revenue.',
        lead: 'Turns raw transactional data into business insight through structured querying, exploratory data analysis, and visualization.',
        insights: 'Demand peaks during lunch and dinner hours.\nLarge is the most frequently ordered size.\nA small number of pizza types make up a large share of sales.',
        approach: 'SQL queries across four relational tables covering orders, order details, pizzas, and pizza types, followed by Python analysis of revenue, products, ordering times, and size preferences.',
        tools: 'MySQL, Python, Pandas, Matplotlib, Jupyter Notebook, Git & GitHub',
        link_url: 'https://github.com/samiurrabbialexme-max/sql-pizza-sales-analysis',
      },
      {
        title: 'Real-Time Mental Health Analysis Using Social Media Data', kind: 'Research', colour: 'orange', stack: 'ML / DL',
        summary: 'Research applying machine learning and deep learning to social media data for mental health analysis.',
      },
    ],
    experience: [{
      title: 'Trainee Business Analyst', org: 'Divine IT', dates: 'Aug 2026 – Oct 2026', logo: '/logos/divine-it.png', logo_zoom: 1.2,
      bullets: 'Organized, structured, and formatted unstructured Excel data for ERP system integration and upload.\nSupported data preparation and analysis for client ERP implementations.\nGained exposure to business operations and technology-driven process management.',
    }],
    leadership: [
      { title: 'Vice President', org: 'BAIUST Robotics Society (BARS)', logo: '/logos/bars.jpg', logo_zoom: 1.14, text: 'Led operational activities for a 100+ member student organization.' },
      { title: 'Event Lead', org: 'IEEE Computer Society Bangladesh Chapter – Team Spark', logo: '/logos/ieee-cs.png', logo_zoom: 0.78, text: 'Managed technical events from planning to execution.' },
      { title: 'Co-Founder & Technical Lead', org: 'Research, Higher Studies & Career Hub', logo_text: 'RHC', text: 'Co-founded a student community platform focused on research, higher studies, and career development.' },
    ],
    education: [
      { title: 'B.Sc. in Computer Science & Engineering', label: 'Sep 2021 – Jul 2025', text: 'Bangladesh Army International University of Science & Technology (BAIUST)', logo: '/logos/baiust.jpg', wide: 1 },
      { title: 'Higher Secondary Certificate', label: '2020', text: 'Science', logo_text: 'HSC', colour: 'green' },
      { title: 'Secondary School Certificate', label: '2018', text: 'Science', logo_text: 'SSC', colour: 'orange' },
    ],
    certifications: [
      { title: 'Digital Product Management', label: 'OSTAD Ltd', text: 'Certification and training', logo_text: 'PM', colour: 'blue' },
      { title: 'Power BI Training', label: 'Microsoft Learn', text: 'Certification and training', logo_text: 'BI', colour: 'orange' },
    ],
    // Two unpublished starting points, using only facts already on the site.
    posts: [
      {
        title: 'Pizza Sales Analytics Project', slug: 'pizza-sales-analytics', category: 'Project', tags: 'MySQL, Python, Pandas, Matplotlib',
        summary: 'Turning raw pizza sales transactions into business insight with SQL and Python.',
        repo_url: 'https://github.com/samiurrabbialexme-max/sql-pizza-sales-analysis',
        body: '## The question\n\n_Write why you started this project._\n\n## Approach\n\nSQL queries across four relational tables covering orders, order details, pizzas, and pizza types, followed by Python analysis of revenue, products, ordering times, and size preferences.\n\n## What I found\n\n- Demand peaks during lunch and dinner hours.\n- Large is the most frequently ordered size.\n- A small number of pizza types make up a large share of sales.\n\n## What I learned\n\n_Write what you would do differently next time._',
      },
      {
        title: 'Real-Time Mental Health Analysis Using Social Media Data', slug: 'mental-health-analysis', category: 'Research', tags: 'Machine Learning, Deep Learning',
        summary: 'Research applying machine learning and deep learning to social media data for mental health analysis.',
        body: '## Problem\n\n_What problem does this research address?_\n\n## Data and method\n\n_Which data and which models did you use?_\n\n## Results\n\n_What did you find?_',
      },
    ],
  },
};
