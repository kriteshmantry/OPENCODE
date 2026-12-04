/**
 * The club's four domains. On the board each one is a core on the same die:
 * the hero, the Domains page, the join form and the command palette all read
 * from this list, so a change here shows up everywhere.
 */

export type DomainId = 'aiml' | 'cyber' | 'web' | 'oss'

export type Phase = { from: number; to: number; t: string; d: string }
export type Module = { area: string; t: string; d: string; meta: [string, string][] }

export interface Domain {
  id: DomainId
  /** Name for rails, chips and labels */
  name: string
  /** The shortest form, for tight spaces on phones */
  tag: string
  /** Name used as a heading */
  title: string
  /** What the domain is on the die */
  core: string
  /** The core's signal colour, readable on both solder masks */
  color: string
  line: string
  summary: string
  focus: string[]
  stack: string[]
  modules: Module[]
  roadmap: Phase[]
}

export const DOMAINS: Domain[] = [
  {
    id: 'aiml',
    name: 'AI/ML',
    tag: 'AI/ML',
    title: 'AI and machine learning',
    core: 'Neural core',
    color: '#6fdcf2',
    line: 'Build the model, then open it up.',
    summary:
      'Models built from first principles: the maths, the training loop and the evaluation, before a library does it for you. Then we ship them as tools people use.',
    focus: ['Machine learning foundations', 'Deep learning and LLMs', 'Applied AI and MLOps'],
    stack: ['Python', 'NumPy', 'PyTorch', 'scikit-learn', 'Hugging Face', 'Jupyter'],
    modules: [
      {
        area: 'Machine learning foundations',
        t: 'Models from first principles',
        d: 'Linear algebra, probability and gradient descent, then regression, trees and ensembles, written by hand before reaching for a library.',
        meta: [['Tooling', 'NumPy, pandas, scikit-learn, Jupyter'], ['Practice', 'Kaggle competitions, a weekly paper group']],
      },
      {
        area: 'Deep learning and LLMs',
        t: 'Neural networks and transformers',
        d: 'CNNs, sequence models and attention; fine-tuning open models and building retrieval-augmented apps on top of them.',
        meta: [['Frameworks', 'PyTorch, Hugging Face, JAX'], ['Focus', 'NLP, LLM fine-tuning, retrieval']],
      },
      {
        area: 'Applied AI and MLOps',
        t: 'From notebook to product',
        d: 'Computer vision, honest evaluation and deployment: packaging a model behind an API and tracking every experiment.',
        meta: [['Stack', 'FastAPI, ONNX, Docker, Weights & Biases'], ['Focus', 'Vision, evaluation, inference cost']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'Python and the maths of ML', d: 'NumPy, pandas, plotting, linear algebra and probability refreshers.' },
      { from: 4, to: 6, t: 'Classical machine learning', d: 'Regression, classification, trees, cross-validation with scikit-learn.' },
      { from: 7, to: 9, t: 'Deep learning', d: 'PyTorch, backpropagation, CNNs and writing your own training loop.' },
      { from: 10, to: 12, t: 'Transformers and deployment', d: 'Attention, fine-tuning an open model, serving it behind an API.' },
    ],
  },
  {
    id: 'cyber',
    name: 'Cybersecurity',
    tag: 'Security',
    title: 'Cybersecurity',
    core: 'Secure enclave',
    color: '#ff6a5c',
    line: 'Break it before anyone else does.',
    summary:
      'Offensive and defensive security: capture-the-flag competitions, reverse engineering and applied cryptography. We find the hole, write it up and help close it.',
    focus: ['CTF and wargames', 'Reverse engineering and binary exploitation', 'Applied cryptography'],
    stack: ['Ghidra', 'GDB with pwndbg', 'Burp Suite', 'Wireshark', 'SageMath', 'pwntools'],
    modules: [
      {
        area: 'Binary pwn and RE',
        t: 'Low-level exploitation',
        d: 'Deep analysis of memory management, heap allocators, ROP chains, ARM and x86 disassembly, and kernel-level vulnerabilities.',
        meta: [['Tooling', 'Ghidra, IDA Pro, GDB with pwndbg, ROPgadget'], ['Targets', 'Linux ELF, glibc heap, Windows PE']],
      },
      {
        area: 'CTF and wargames',
        t: 'Competitive hacking',
        d: 'Competing in top-tier CTFs (PicoCTF, CSAW, DefCon Quals, NullCTF) across web, crypto, forensics and OSINT.',
        meta: [['Practice', 'HackTheBox, Root-Me, OverTheWire, CTFtime'], ['Formats', 'Jeopardy, attack-defence, king of the hill']],
      },
      {
        area: 'Applied cryptography',
        t: 'Privacy and zero-knowledge',
        d: 'Researching elliptic curves, lattice-based post-quantum algorithms, SNARKs and secure multiparty computation.',
        meta: [['Tooling', 'SageMath, Circom, Rust Crypto, Arkworks'], ['Focus', 'ZK rollups, lattice attacks, side-channel analysis']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'Linux and web defence', d: 'Shell navigation, HTTP internals, SQLi, XSS, SSRF, Burp Suite.' },
      { from: 4, to: 6, t: 'Crypto and forensics', d: 'Classic and RSA attacks, Wireshark packet dumps, Volatility memory analysis.' },
      { from: 7, to: 9, t: 'Assembly and reversing', d: 'x86-64 calling conventions, Ghidra decompilation, cracking binaries.' },
      { from: 10, to: 12, t: 'Binary exploitation', d: 'Stack buffer overflows, shellcoding, ret2libc, DEP and ASLR bypass.' },
    ],
  },
  {
    id: 'web',
    name: 'Web development',
    tag: 'Web',
    title: 'Web development',
    core: 'Interface core',
    color: '#f27ad8',
    line: 'Ship what people touch.',
    summary:
      'Fast, accessible web apps, from the first HTML tag to a deployed full-stack system. Every club tool needs a front door, and this core builds it.',
    focus: ['Frontend and design systems', 'Backends and APIs', 'Cloud and DevOps'],
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'Vercel'],
    modules: [
      {
        area: 'Frontend engineering',
        t: 'Interfaces people enjoy',
        d: 'Semantic HTML, modern CSS and React, with accessibility, performance budgets and a shared design system.',
        meta: [['Stack', 'TypeScript, React, Tailwind CSS, Vite'], ['Focus', 'Accessibility, Core Web Vitals, motion']],
      },
      {
        area: 'Backends and APIs',
        t: 'Services that hold up',
        d: 'REST and GraphQL APIs, authentication, databases and caching, designed to survive real traffic.',
        meta: [['Stack', 'Node.js, Go, PostgreSQL, Redis'], ['Focus', 'Auth, data modelling, testing']],
      },
      {
        area: 'Cloud and DevOps',
        t: 'Ship it, keep it up',
        d: 'CI pipelines, containers and deployments, plus the monitoring that tells you when something breaks.',
        meta: [['Stack', 'Docker, GitHub Actions, Vercel, AWS'], ['Focus', 'CI/CD, observability, cost']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'HTML, CSS and JavaScript', d: 'Semantic markup, flexbox and grid layouts, the DOM and fetch.' },
      { from: 4, to: 6, t: 'React and TypeScript', d: 'Components, state, routing and typed props in a real project.' },
      { from: 7, to: 9, t: 'Backends and databases', d: 'Node.js, REST APIs, PostgreSQL schemas and authentication.' },
      { from: 10, to: 12, t: 'Deploy and scale', d: 'Docker, CI pipelines, Vercel and performance audits.' },
    ],
  },
  {
    id: 'oss',
    name: 'Open source',
    tag: 'Open source',
    title: 'Open source',
    core: 'Shared bus',
    color: '#e9bc52',
    line: 'Read the source. Write the patch.',
    summary:
      'Systems programming and open-source tooling, released under MIT or Apache licences, plus patches sent upstream to projects like Linux and Rust. It is the bus every other core talks over.',
    focus: ['Systems and kernel', 'Developer tooling', 'Distributed infrastructure'],
    stack: ['Git', 'Rust', 'C', 'Go', 'eBPF', 'Kubernetes'],
    modules: [
      {
        area: 'Systems and kernel',
        t: 'Rust and Linux subsystems',
        d: 'Building device drivers, async network runtimes and memory-safe OS modules, and shipping upstream patches to Linux and Rust.',
        meta: [['Languages', 'Rust, C, modern C++20, eBPF'], ['Targets', 'Linux kernel, Tokio async, WebAssembly']],
      },
      {
        area: 'Developer tooling',
        t: 'CLIs and security scanners',
        d: 'Creating open-source frameworks (VulnScan, BruteForge, NullTrace) used by security practitioners worldwide.',
        meta: [['Ecosystem', 'Go, Python, Clap, Rayon'], ['Licence', 'Free and open source, MIT or Apache-2.0']],
      },
      {
        area: 'Distributed infrastructure',
        t: 'P2P and cloud native',
        d: 'Architecting resilient microservices, decentralised storage over IPFS, container orchestration and WebAssembly runtimes.',
        meta: [['Stack', 'Docker, Kubernetes, libp2p, gRPC'], ['Focus', 'Fault tolerance, consensus, distributed caching']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'Git and C fundamentals', d: 'Git workflows, rebasing, pointers, memory models, POSIX APIs.' },
      { from: 4, to: 6, t: 'Modern Rust', d: 'The borrow checker, ownership, lifetimes, cargo, safe concurrency.' },
      { from: 7, to: 9, t: 'Networking and async', d: 'The Tokio runtime, TCP and UDP sockets, writing high-throughput servers.' },
      { from: 10, to: 12, t: 'Upstream contributions', d: 'Contributing to large repos, writing RFCs, review etiquette, kernel patches.' },
    ],
  },
]

export const domainById = (id: string | null | undefined): Domain | undefined => DOMAINS.find(d => d.id === id)

/** "AI/ML, cybersecurity, web development and open source" */
export const DOMAIN_LIST_TEXT = 'AI/ML, cybersecurity, web development and open source'

/** The domain's name as it reads mid-sentence: "the web development roadmap", "the AI/ML roadmap" */
export const inlineName = (d: Domain) => (d.id === 'aiml' ? d.name : d.name.toLowerCase())
