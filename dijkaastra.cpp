#include <iostream>
#include <vector>
#include <set>
#include <climits>

using namespace std;

void dijkstra(int source, const vector<vector<pair<int, int>>>& graph) {
    int n = graph.size();
    vector<int> distance(n, INT_MAX);
    set<pair<int, int>> s; // Set to store (distance, vertex) pairs

    distance[source] = 0;
    s.insert({0, source});

    while (!s.empty()) {
        auto it = s.begin(); // Get the vertex with the smallest distance
        int dist = it->first;
        int u = it->second;
        s.erase(it); // Remove the vertex from the set

        // Check all adjacent vertices
        for (const auto& edge : graph[u]) {
            int v = edge.first;
            int weight = edge.second;

            // Relaxation step
            if (distance[u] + weight < distance[v]) {
                // If the vertex is already in the set, remove it
                if (distance[v] != INT_MAX) {
                    s.erase(s.find({distance[v], v}));
                }

                // Update the distance
                distance[v] = distance[u] + weight;
                s.insert({distance[v], v}); // Insert the updated distance
            }
        }
    }

    // Print distances from source to all vertices
    for (int i = 0; i < n; i++) {
        cout << "Distance from source to vertex " << i << " is " << distance[i] << endl;
    }
}

int main() {
    // Example graph represented as an adjacency list
    vector<vector<pair<int, int>>> graph = {
        {{1, 4}, {2, 1}},     // 0: (1, 4), (2, 1)
        {{0, 4}, {3, 1}},     // 1: (0, 4), (3, 1)
        {{0, 1}, {3, 5}},     // 2: (0, 1), (3, 5)
        {{1, 1}, {2, 5}}      // 3: (1, 1), (2, 5)
    };

    int source = 0; // Starting vertex
    dijkstra(source, graph);

    return 0;
}
