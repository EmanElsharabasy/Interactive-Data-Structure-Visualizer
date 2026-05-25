# 🌳 Interactive Data Structure Visualizer

An interactive, web-based educational tool designed to help students, developers, and competitive programmers understand how complex data structures work under the hood. This visualizer provides real-time, step-by-step animations for core operations in Heaps, Red-Black Trees, and Hash Tables.

  This is a code bundle for Interactive Data Structure Visualizer. The original project is available at https://www.figma.com/design/uNCy7YmzclLkTJMNFZK9x0/Interactive-Data-Structure-Visualizer.

## ✨ Features

### 1. Heap (Max Heap)
Visualize how the heap property is maintained through tree balancing algorithms.
* **Insert:** Watch how a new element is added at the bottom and bubbles up (`Heapify-Up`).
* **Delete:** See the root node being removed, replaced by the last element, and sinking down (`Heapify-Down`).

### 2. Red-Black Tree (RBT)
Understand the self-balancing nature of Red-Black Trees with dynamic color coding and tree rotations.
* **Insert:** Step-by-step visualization of node insertion, recoloring, and Left/Right rotations to maintain RBT properties.
* **Delete:** Interactive removal of nodes while visualizing complex rebalancing cases.
* **Search:** Traverse the tree to find specific values efficiently ($O(\log n)$).

### 3. Hash Table
Explore how hashing works, including hash function computation and collision resolution.
* **Insert:** Compute the hash key and insert key-value pairs into the table.
* **Delete:** Remove elements and handle the restructuring of the bucket/chain.
* **Search:** Visualize the constant time ($O(1)$) lookup process.

---

## 🛠 Getting Started

To run this project locally on your machine, follow these steps:

### Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed on your system.

### Installation & Running

1. Clone the repository:
   ```bash
   git clone [https://github.com/EmanElsharabasy/Interactive-Data-Structure-Visualizer.git](https://github.com/EmanElsharabasy/Interactive-Data-Structure-Visualizer.git)
2. Navigate to the project directory:
   ```bash
   cd Interactive-Data-Structure-Visualizer
   ```
3. Install the required dependencies:
   ```bash
   npm install
   ```
4. Start the local development server:
   ```bash
   npm run dev
   ```
5. Open your terminal and click on the local link provided (usually `http://localhost:5173` or `http://localhost:3000`) to view the application in your browser.
