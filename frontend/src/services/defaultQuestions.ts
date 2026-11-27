import type { GeneratedQuiz, QuizQuestion, SkillLevel } from "../types/learning";

export function getDefaultPlacementQuestions(topic: string = "Computer Science"): QuizQuestion[] {
  const clean = topic.trim() || "Computer Science";
  return [
    {
      id: "pl-def-1",
      question: `In ${clean}, what is the fundamental purpose of abstraction and modularity?`,
      options: [
        "To hide complexity and isolate functionality into reusable, independent components",
        "To increase code file sizes and make compilation slower",
        "To prevent other developers from modifying variables",
        "To run all code in a single procedural script file"
      ],
      correctIndex: 0,
      difficulty: "Beginner",
      explanation: "Abstraction allows engineers to manage complexity by exposing clean interfaces while encapsulating implementation details.",
      conceptTag: "Core Principles"
    },
    {
      id: "pl-def-2",
      question: `Which data structure provides O(1) average-time complexity for key-based value lookups?`,
      options: [
        "Singly Linked List",
        "Hash Map / Hash Table",
        "Unsorted Array",
        "Binary Search Tree (Unbalanced)"
      ],
      correctIndex: 1,
      difficulty: "Intermediate",
      explanation: "Hash maps compute an index from a key via a hashing function, allowing constant-time average lookups.",
      conceptTag: "Data Structures"
    },
    {
      id: "pl-def-3",
      question: `When designing network APIs or client-server protocols for ${clean}, what does idempotency mean?`,
      options: [
        "A request takes twice as long to process on every consecutive call",
        "Making the identical request multiple times produces the same server state as making it once",
        "The server always generates a new unique database record on every call",
        "Requests can only be sent over WebSocket connections"
      ],
      correctIndex: 1,
      difficulty: "Intermediate",
      explanation: "Idempotent operations (such as HTTP GET, PUT, and DELETE) can be safely retried without unintended side effects.",
      conceptTag: "API Design & Protocols"
    },
    {
      id: "pl-def-4",
      question: `What is the primary danger of unhandled race conditions in concurrent or asynchronous code in ${clean}?`,
      options: [
        "Code comments are deleted automatically during compilation",
        "Unpredictable execution order leading to inconsistent data states and hard-to-reproduce bugs",
        "The computer display refresh rate decreases to 30Hz",
        "All variables are automatically converted to strings"
      ],
      correctIndex: 1,
      difficulty: "Advanced",
      explanation: "Race conditions occur when operations depend on the uncontrolled timing of concurrent processes, creating silent bugs and data corruption.",
      conceptTag: "Concurrency & Asynchrony"
    },
    {
      id: "pl-def-5",
      question: `In modern software deployment for ${clean}, why is Continuous Integration & Continuous Delivery (CI/CD) considered industry standard?`,
      options: [
        "It eliminates the need to review code before pushing to production",
        "It automatically tests, validates, and deploys verified incremental changes with minimal manual intervention",
        "It replaces version control systems like Git",
        "It prevents developers from making code commits on weekends"
      ],
      correctIndex: 1,
      difficulty: "Advanced",
      explanation: "CI/CD automates test execution and deployment pipelines, reducing regression risks and accelerating release cadence.",
      conceptTag: "DevOps & Engineering Practices"
    }
  ];
}

export function getDefaultPracticeQuiz(
  topic: string = "Computer Science",
  focusModule?: string,
  level: SkillLevel = "Intermediate",
  count: number = 5
): GeneratedQuiz {
  const cleanTopic = topic.trim() || "Computer Science";
  const cleanFocus = (focusModule && focusModule.trim()) || cleanTopic;
  const cleanLevel: SkillLevel = level || "Intermediate";

  const allQuestions: QuizQuestion[] = [
    {
      id: `def-q-1-${Date.now()}`,
      question: `In ${cleanTopic} (${cleanFocus}), which design pattern is best suited for enforcing predictable state updates and avoiding unexpected side-effects?`,
      options: [
        "Pure functions and unidirectional data flow architecture",
        "Global mutable singletons accessed directly by all components",
        "Deeply nested synchronous callbacks without error handlers",
        "Modifying state directly without schema validation or setters"
      ],
      correctIndex: 0,
      difficulty: cleanLevel,
      explanation: "Pure functions and unidirectional data flow ensure that state transitions are deterministic, easily tracked, and simple to unit test.",
      conceptTag: "Architecture & State"
    },
    {
      id: `def-q-2-${Date.now()}`,
      question: `When building robust error handling in ${cleanFocus}, what is the recommended industry approach?`,
      options: [
        "Swallowing all exceptions silently with empty catch blocks",
        "Structured error boundaries with contextual logging and graceful recovery fallbacks",
        "Terminating the server process immediately whenever an error occurs",
        "Ignoring asynchronous promise rejections"
      ],
      correctIndex: 1,
      difficulty: cleanLevel,
      explanation: "Contextual error boundaries isolate failures, provide actionable telemetry logs, and maintain system availability.",
      conceptTag: "Error Handling & Reliability"
    },
    {
      id: `def-q-3-${Date.now()}`,
      question: `What is the most effective approach for optimizing runtime performance and throughput in ${cleanFocus}?`,
      options: [
        "Strategic caching, memoization of heavy computations, and reducing payload sizes",
        "Adding arbitrary setTimeout delays between operations",
        "Sending complete database tables in every API request",
        "Executing CPU-intensive loops synchronously on the main UI thread"
      ],
      correctIndex: 0,
      difficulty: cleanLevel,
      explanation: "Caching frequently accessed results, memoizing expensive calculations, and keeping payloads lean minimize latency and maximize throughput.",
      conceptTag: "Performance Optimization"
    },
    {
      id: `def-q-4-${Date.now()}`,
      question: `How should sensitive credentials, API keys, and database passwords be managed in ${cleanTopic}?`,
      options: [
        "Hardcoding them directly inside client-side repository source files",
        "Storing them in server-side environment variables and encrypted secret managers",
        "Committing secrets into public Git repositories for easy access",
        "Storing master database passwords in client browser localStorage"
      ],
      correctIndex: 1,
      difficulty: cleanLevel,
      explanation: "Environment variables and encrypted secret vaults prevent credentials from being exposed in client bundles or version control.",
      conceptTag: "Security & Authentication"
    },
    {
      id: `def-q-5-${Date.now()}`,
      question: `Which testing strategy provides the highest confidence when deploying changes in ${cleanFocus}?`,
      options: [
        "Relying solely on quick manual spot-checks right before production deployment",
        "A combination of automated unit tests, integration tests, and regression test suites",
        "Disabling all test suites whenever tight sprint deadlines arise",
        "Deploying directly to production and waiting for end users to report broken features"
      ],
      correctIndex: 1,
      difficulty: cleanLevel,
      explanation: "Comprehensive automated test suites verify individual logic units as well as end-to-end integration contracts before shipping.",
      conceptTag: "Testing & Quality Assurance"
    },
    {
      id: `def-q-6-${Date.now()}`,
      question: `What is the primary role of asynchronous programming (e.g. async/await or event loops) in modern ${cleanTopic} applications?`,
      options: [
        "To allow non-blocking I/O operations while keeping the application responsive to user interactions",
        "To force the processor to execute one single operation at a time with full thread locking",
        "To guarantee that network requests always finish in zero milliseconds",
        "To bypass security checks and authentication headers"
      ],
      correctIndex: 0,
      difficulty: cleanLevel,
      explanation: "Non-blocking asynchronous I/O allows applications to handle network, file, and database operations without freezing the main thread.",
      conceptTag: "Asynchronous Architecture"
    },
    {
      id: `def-q-7-${Date.now()}`,
      question: `When managing data persistence in ${cleanTopic}, what is the main benefit of database transactions (ACID properties)?`,
      options: [
        "Ensuring data operations either fully succeed or roll back entirely without leaving corrupt partial states",
        "Doubling the storage space required for every saved record",
        "Converting relational SQL tables automatically into unstructured text files",
        "Preventing any user from writing data to the database simultaneously"
      ],
      correctIndex: 0,
      difficulty: cleanLevel,
      explanation: "ACID transactions guarantee atomicity, consistency, isolation, and durability, protecting against partial writes during crashes.",
      conceptTag: "Data Integrity & Storage"
    },
    {
      id: `def-q-8-${Date.now()}`,
      question: `In modern modular software design, what does 'Loose Coupling' achieve?`,
      options: [
        "Components depend minimally on each other's internal details, making updates, testing, and replacement straightforward",
        "Every function must call every other function in the codebase",
        "Code cannot be compiled into distinct packages or libraries",
        "Variables must be declared without types or schemas"
      ],
      correctIndex: 0,
      difficulty: cleanLevel,
      explanation: "Loose coupling ensures components can evolve and be refactored independently without breaking downstream consumers.",
      conceptTag: "Modular Design"
    }
  ];

  const selectedQuestions = allQuestions.slice(0, Math.min(count, allQuestions.length));

  return {
    quizTitle: `${cleanFocus} Practice Quiz`,
    topic: cleanTopic,
    difficulty: cleanLevel,
    questions: selectedQuestions,
  };
}
