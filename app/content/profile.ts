type ProfileLink = {
  name: string;
  icon: 'github' | 'linkedin' | 'scholar';
  href: string;
};

type Identity = {
  name: string;
  givenName: string;
  familyName: string;
  email: string;
  website: string;
  links: readonly ProfileLink[];
};

const givenName = 'Romil';
const familyName = 'Lodaya';

export const identity: Identity = {
  name: `${givenName} ${familyName}`,
  givenName,
  familyName,
  email: 'hello@romillodaya.com',
  website: 'https://romillodaya.github.io/',
  links: [
    { name: 'GitHub', icon: 'github', href: 'https://github.com/romillodaya' },
    { name: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/in/romil-lodaya/' },
    { name: 'Google Scholar', icon: 'scholar', href: 'https://scholar.google.com/citations?user=qtpDmGoAAAAJ&hl=en' },
  ],
};

export const cvPdfPath = '/cv/romil-lodaya-cv.pdf';

type ResearchInterests = {
  focus: string;
  cvFocus: string;
  directions: readonly { title: string; description: string }[];
};

export const researchInterests: ResearchInterests = {
  focus: 'I work on numerical methods for machine learning and data.',
  cvFocus: 'Numerical methods for machine learning and data.',
  directions: [
    {
      title: 'Multilevel solvers for graphs built from data',
      description: 'I want to test when random or search-derived hierarchies are enough and study operator-based and learned interpolation on weighted, high-dimensional k-nearest-neighbour graphs.',
    },
    {
      title: 'A posteriori error indicators for approximate algorithms',
      description: 'I want to find residual-like signals for search, sampling, and learned solvers. I would start with training-free indicators and calibrate them, then seek bounds where the structure allows.',
    },
    {
      title: 'Preconditioning for scientific machine learning',
      description: 'I want to use preconditioning and multilevel methods to make neural operators cheaper to train and easier to trust.',
    },
  ],
};

export const multigridHnsw = {
  slug: 'multigrid-hnsw',
  title: 'HNSW layers as multigrid coarse grids',
  question: 'What makes a good coarse level for a problem defined on data rather than on a mesh?',
  preview: {
    summary: 'The HNSW nearest-neighbour index stores points in layers of decreasing density. I used its sparser layers as coarse grids to solve a graph Poisson problem.',
    result: '17 V-cycles on 2D data, 19 with random samples of the same sizes.',
    linkLabel: 'Read about graph coarsening',
  },
  intuition: 'HNSW is an approximate nearest-neighbour index. Its layers shrink geometrically, so there are about log n levels, each with a different distance scale. Search descends from the sparsest layer to the base graph. I used the same layers in a V-cycle, where a coarser graph can correct error that spans many nodes on the fine graph.',
  setup: 'I solved a graph Poisson problem on a k-nearest-neighbour graph using geometric interpolation and Galerkin coarse operators.',
  tolerance: '10⁻⁸',
  results: [
    { method: 'HNSW layers, 2D', result: '17 V-cycles' },
    { method: 'HNSW layers, 64D', result: '10 V-cycles' },
    { method: 'Random samples of the same sizes', result: '19 V-cycles' },
    { method: 'Jacobi, after 2,000 sweeps', result: '≈ 4 × 10⁻³' },
  ],
  interpretation: 'The control points to spread-out random coarsening as the source of the gain.',
  limits: [
    'With Gaussian edge weights, the convergence factor slowed to 0.86 per cycle. This is a case where algebraic multigrid uses operator-based interpolation.',
    'The Galerkin operators filled in. One V-cycle cost about as much as 17 Jacobi sweeps in 2D and 100 sweeps in 64 dimensions.',
  ],
  cvBullets: [
    'Solved a graph Poisson problem on a k-nearest-neighbour graph using HNSW layers, geometric interpolation, and Galerkin coarse operators.',
    'Reached a tolerance of 10⁻⁸ in 17 V-cycles on 2D data and 10 on 64D data. Jacobi was still near 4 × 10⁻³ after 2,000 sweeps.',
    'Random coarse grids of the same sizes took 19 V-cycles. Gaussian edge weights slowed convergence to a factor of 0.86 per cycle.',
  ],
};

export const hnswResiduals = {
  slug: 'hnsw-residuals',
  title: 'Detecting misses in nearest-neighbour search',
  question: 'Can an approximate algorithm tell, from its own state, that its answer is wrong?',
  preview: {
    summary: 'An approximate nearest-neighbour search returns a point and a distance even when it misses the nearest point. I checked how often it missed and how large the errors were in different regions.',
    result: 'One region missed 34% of the time with small errors. Another missed 7%, with only severe errors.',
    linkLabel: 'Read about search errors',
  },
  intuition: 'An approximate nearest-neighbour search returns a point and a distance even when it misses the nearest point. The output alone gives no indication that it missed.',
  criteria: [
    'Use only what the search has seen.',
    'Require neither ground truth nor training.',
    'Cost less to compute than the search itself.',
  ],
  benchmark: 'I checked 2,400 searches by brute force on a 770-point 2D benchmark.',
  findings: [
    { label: 'Frequency and severity', detail: 'One region missed 34% of the time with small errors. Another missed 7% of the time, and every miss there was severe.' },
    { label: 'Search effort', detail: 'Increasing search effort sometimes increased error. The failures that survived high effort satisfied the stopping criterion while a better neighbour was still reachable.' },
    { label: 'Index connectivity', detail: 'Across 60 graphs, the fraction of poorly connected nodes had a correlation of −0.82 with recall. That statistic describes the index as a whole.' },
  ],
  status: 'I haven’t proposed a search residual.',
  cvBullets: [
    'Checked 2,400 searches by brute force on a 770-point 2D benchmark. One region missed 34% of the time with small errors. Another missed 7%, with only severe errors.',
    'Across 60 graphs, the fraction of poorly connected nodes correlated with recall at −0.82. This measures index connectivity and leaves per-query error unresolved.',
    'Found that high-effort failures could satisfy the stopping criterion while a better neighbour remained reachable. Left the search residual as an open question.',
  ],
};

export const researchProjects = [multigridHnsw, hnswResiduals] as const;

type Experience = {
  role: string;
  organization: string;
  location?: string;
  period: string;
  summary: string;
  cvBullets: readonly string[];
};

export const experience: readonly Experience[] = [
  {
    role: 'AI/ML Engineer',
    organization: 'Vobble',
    period: 'November 2026 – present',
    summary: 'I train and fine-tune audio models on rented H100/A100-class GPUs.',
    cvBullets: ['Train and fine-tune audio models on rented H100/A100-class GPUs.'],
  },
  {
    role: 'Machine Learning Scientist',
    organization: 'Coachbuddy.ai',
    period: 'May 2024 – June 2026',
    summary: 'I worked on badminton analytics with YOLO-based detection and tracking. I posed reconstruction of the shuttle’s 3D trajectory from 2D video as a convex optimization problem that runs in real time on Jetson Nano devices.',
    cvBullets: [
      'Built YOLO-based detection and tracking for badminton analytics. Posed 3D shuttle trajectory reconstruction from 2D video as a convex optimization problem that ran in real time on Jetson Nano devices.',
    ],
  },
  {
    role: 'Data Science Engineer',
    organization: 'VuNet Systems',
    location: 'Bangalore',
    period: 'June 2022 – April 2024',
    summary: 'I used ML for capacity planning on UPI payment infrastructure and analysed infrastructure metrics to find root causes. I used clustering and LLMs to reduce alerts.',
    cvBullets: [
      'Applied ML to capacity planning for UPI payment infrastructure. Analysed infrastructure metrics to find root causes and used clustering and LLMs to reduce alerts.',
    ],
  },
  {
    role: 'Project Intern',
    organization: 'Infineon Technologies',
    location: 'Bangalore',
    period: 'July 2021 – May 2022',
    summary: 'I worked on in-house data lake infrastructure for large-scale data management.',
    cvBullets: ['Worked on in-house data lake infrastructure for large-scale data management.'],
  },
  {
    role: 'Software Development Intern',
    organization: 'Paralaxiom Technologies',
    location: 'Bangalore',
    period: 'March 2020 – June 2020',
    summary: 'I worked on an automated training pipeline for object-detection networks and a backend for computer-vision apps.',
    cvBullets: ['Worked on an automated training pipeline for object-detection networks and a backend for computer-vision apps.'],
  },
];

type Education = {
  degree: string;
  institution: string;
  location: string;
  period: string;
  cgpa: string;
  highlights: readonly string[];
  cvBullets: readonly string[];
};

export const education: readonly Education[] = [
  {
    degree: 'M.E. in Machine Learning',
    institution: 'Manipal School of Information Sciences (MAHE)',
    location: 'Manipal',
    period: '2020–2022',
    cgpa: '9.76/10',
    highlights: [
      'A+ in Applied Linear Algebra, both probability and statistics courses, Deep Learning, and Reinforcement Learning.',
      '10.0/10 GPA in the second semester.',
    ],
    cvBullets: [
      'Earned A+ grades in Applied Linear Algebra, both probability and statistics courses, Deep Learning, and Reinforcement Learning.',
      'Earned a 10.0/10 GPA in the second semester.',
    ],
  },
  {
    degree: 'B.Tech in Electronics and Telecommunication',
    institution: 'Shri Guru Gobind Singhji Institute of Engineering and Technology (SGGSIET)',
    location: 'Nanded',
    period: '2016–2020',
    cgpa: '7.78/10',
    highlights: ['Research in the Signal and Image Processing lab.'],
    cvBullets: ['Conducted research in the Signal and Image Processing lab.'],
  },
];

export type Publication = {
  authors: readonly { initials: string; familyName: string }[];
  selfIndex?: number;
  abbreviatedAuthors?: boolean;
  kind: 'article' | 'inproceedings';
  citationKey: string;
  title: string;
  venue: string;
  volume?: number;
  issue?: number;
  part?: string;
  series?: string;
  year: number;
  pages: string;
  note: string;
};

export const publications: readonly Publication[] = [
  {
    authors: [
      { initials: 'R.', familyName: 'Verma' },
      { initials: 'N.', familyName: 'Kumar' },
      { initials: 'A.', familyName: 'Patil' },
    ],
    abbreviatedAuthors: true,
    kind: 'article',
    citationKey: 'verma2021monusac',
    title: 'MoNuSAC2020: A Multi-Organ Nuclei Segmentation and Classification Challenge',
    venue: 'IEEE Transactions on Medical Imaging',
    volume: 40,
    issue: 12,
    year: 2021,
    pages: '3413–3423',
    note: 'Co-author (challenge participant)',
  },
  {
    authors: [
      { initials: 'N. A.', familyName: 'Shah' },
      { initials: 'D.', familyName: 'Gupta' },
      { initials: 'R.', familyName: 'Lodaya' },
      { initials: 'U.', familyName: 'Baid' },
      { initials: 'S.', familyName: 'Talbar' },
    ],
    selfIndex: 2,
    kind: 'inproceedings',
    citationKey: 'shah2021colorectal',
    title: 'Colorectal Cancer Segmentation Using Atrous Convolution and Residual Enhanced UNet',
    venue: 'Computer Vision and Image Processing (CVIP 2020)',
    part: 'Part I',
    series: 'Springer CCIS',
    year: 2021,
    pages: '451–462',
    note: 'This paper builds on the DigestPath 2019 work.',
  },
];

type Award = {
  placement: string;
  event: string;
  venue: string;
};

export const awards: readonly Award[] = [
  { placement: '7th of 150+ teams', event: 'MoNuSAC 2020 nuclei segmentation challenge', venue: 'IEEE ISBI' },
  { placement: '9th place (finals)', event: 'ADAM challenge (age-related macular degeneration)', venue: 'IEEE ISBI' },
  { placement: '4th place', event: 'Image segmentation competition', venue: 'NCVPRIPG, IIT Hyderabad' },
];

type EarlierProject = {
  title: string;
  summary: string;
};

export const medicalImagingProjects: readonly EarlierProject[] = [
  {
    title: 'Multi-organ nuclei segmentation and classification',
    summary: 'I worked with H&E images, ResNet and EfficientNet encoders, UNet, and FPN.',
  },
  {
    title: 'DigestPath 2019',
    summary: 'I worked on whole-slide colonoscopy tissue segmentation. The slides exceeded GPU memory, so I used sliding windows and a U-Net with atrous convolutions and residual blocks to preserve wider tissue context.',
  },
  {
    title: 'ADAM challenge',
    summary: 'I worked on detecting and segmenting the optic disc and localising the fovea. I also worked on classifying images with and without age-related macular degeneration.',
  },
];

export const earlierProjects: readonly EarlierProject[] = [
  ...medicalImagingProjects,
  {
    title: 'Road-quality analysis',
    summary: 'I used smartphone accelerometer data and KMeans++ to cluster 100 m road segments.',
  },
];

type Skills = {
  programming: readonly { name: string; proficiency: string }[];
  tools: readonly string[];
  mathematics: readonly string[];
};

export const skills: Skills = {
  programming: [
    { name: 'Python', proficiency: 'advanced' },
    { name: 'JavaScript', proficiency: 'intermediate' },
    { name: 'C/C++', proficiency: 'beginner' },
  ],
  tools: ['PyTorch', 'TensorFlow', 'NumPy', 'SciPy', 'ONNX/TensorRT', 'OpenCV', 'SQL'],
  mathematics: ['Linear algebra', 'numerical linear algebra', 'probability and statistics', 'optimization'],
};
