package com.upi.fraud;

import com.google.gson.Gson;
import spark.Request;
import spark.Response;
import weka.classifiers.functions.Logistic;
import weka.core.Attribute;
import weka.core.DenseInstance;
import weka.core.Instance;
import weka.core.Instances;

import java.sql.*;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static spark.Spark.*;

public class RestServer {
    private static final String DB_URL = "jdbc:mysql://localhost:3306/upi_fraud_db";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "Luffy@1267";

    private static Gson gson = new Gson();
    private static Logistic model;
    private static Map<String, List<TransactionRecord>> userTransactionHistory = new HashMap<>();

    static class TransactionRecord {
        String upiId;
        double amount;
        String type;
        LocalDateTime timestamp;

        TransactionRecord(String upiId, double amount, String type, LocalDateTime timestamp) {
            this.upiId = upiId;
            this.amount = amount;
            this.type = type;
            this.timestamp = timestamp;
        }
    }

    public static void main(String[] args) {
        // Set port
        port(4567);

        // Enable CORS
        before((request, response) -> {
            response.header("Access-Control-Allow-Origin", "*");
            response.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            response.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
            response.type("application/json");
        });

        // Handle OPTIONS requests
        options("/*", (request, response) -> {
            String accessControlRequestHeaders = request.headers("Access-Control-Request-Headers");
            if (accessControlRequestHeaders != null) {
                response.header("Access-Control-Allow-Headers", accessControlRequestHeaders);
            }
            String accessControlRequestMethod = request.headers("Access-Control-Request-Method");
            if (accessControlRequestMethod != null) {
                response.header("Access-Control-Allow-Methods", accessControlRequestMethod);
            }
            return "OK";
        });

        // Train ML model
        try {
            trainEnhancedModel();
            System.out.println("✓ Enhanced ML Model trained successfully!");
        } catch (Exception e) {
            System.err.println("✗ Failed to train model: " + e.getMessage());
            e.printStackTrace();
        }

        // Define all routes
        System.out.println("Registering routes...");

        post("/signup", "application/json", RestServer::handleSignup);
        System.out.println("✓ POST /signup registered");

        post("/login", "application/json", RestServer::handleLogin);
        System.out.println("✓ POST /login registered");

        post("/check", "application/json", RestServer::handleCheckTransaction);
        System.out.println("✓ POST /check registered");

        get("/transactions", "application/json", RestServer::handleGetTransactions);
        System.out.println("✓ GET /transactions registered");

        get("/transactions/search", "application/json", RestServer::handleSearchTransactions);
        System.out.println("✓ GET /transactions/search registered");

        get("/blacklist", "application/json", RestServer::handleGetBlacklist);
        System.out.println("✓ GET /blacklist registered");

        post("/blacklist", "application/json", RestServer::handleAddToBlacklist);
        System.out.println("✓ POST /blacklist registered");

        delete("/blacklist/:upiId", "application/json", RestServer::handleRemoveFromBlacklist);
        System.out.println("✓ DELETE /blacklist/:upiId registered");

        get("/stats", "application/json", RestServer::handleGetStats);
        System.out.println("✓ GET /stats registered");

        // Test route
        get("/test", (req, res) -> {
            res.type("application/json");
            return "{\"status\":\"Server is running!\",\"timestamp\":\"" + LocalDateTime.now() + "\"}";
        });
        System.out.println("✓ GET /test registered");

        awaitInitialization();
        System.out.println("\n===========================================");
        System.out.println("🚀 Server started successfully!");
        System.out.println("📡 Listening on: http://localhost:4567");
        System.out.println("🧪 Test endpoint: http://localhost:4567/test");
        System.out.println("===========================================\n");
    }

    private static String handleSignup(Request req, Response res) {
        System.out.println("Signup request received");
        try {
            Map<String, String> body = gson.fromJson(req.body(), Map.class);
            String username = body.get("username");
            String password = body.get("password");
            String email = body.get("email");

            if (username == null || password == null || username.trim().isEmpty() || password.trim().isEmpty()) {
                return gson.toJson(Map.of("success", false, "message", "Username and password are required"));
            }

            try (Connection conn = getConnection();
                 PreparedStatement checkStmt = conn.prepareStatement(
                         "SELECT COUNT(*) FROM users WHERE username = ?")) {

                checkStmt.setString(1, username);
                ResultSet rs = checkStmt.executeQuery();

                if (rs.next() && rs.getInt(1) > 0) {
                    return gson.toJson(Map.of("success", false, "message", "Username already exists"));
                }
            }

            try (Connection conn = getConnection();
                 PreparedStatement stmt = conn.prepareStatement(
                         "INSERT INTO users (username, password, email) VALUES (?, ?, ?)")) {

                stmt.setString(1, username);
                stmt.setString(2, password);
                stmt.setString(3, email);
                stmt.executeUpdate();

                System.out.println("User created: " + username);
                return gson.toJson(Map.of(
                        "success", true,
                        "message", "Account created successfully",
                        "username", username
                ));
            }
        } catch (Exception e) {
            System.err.println("Signup error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleLogin(Request req, Response res) {
        System.out.println("Login request received");
        try {
            Map<String, String> body = gson.fromJson(req.body(), Map.class);
            String username = body.get("username");
            String password = body.get("password");

            try (Connection conn = getConnection();
                 PreparedStatement stmt = conn.prepareStatement(
                         "SELECT * FROM users WHERE username = ? AND password = ?")) {

                stmt.setString(1, username);
                stmt.setString(2, password);
                ResultSet rs = stmt.executeQuery();

                Map<String, Object> response = new HashMap<>();
                if (rs.next()) {
                    response.put("success", true);
                    response.put("message", "Login successful");
                    response.put("username", username);
                    System.out.println("Login successful: " + username);
                } else {
                    response.put("success", false);
                    response.put("message", "Invalid credentials");
                    System.out.println("Login failed: " + username);
                }
                return gson.toJson(response);
            }
        } catch (Exception e) {
            System.err.println("Login error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleCheckTransaction(Request req, Response res) {
        System.out.println("Check transaction request received");
        try {
            Map<String, Object> body = gson.fromJson(req.body(), Map.class);
            String upiId = (String) body.get("upiId");
            double amount = ((Number) body.get("amount")).doubleValue();
            String type = (String) body.get("type");

            System.out.println("Checking: " + upiId + " - ₹" + amount + " - " + type);

            Map<String, Object> response = new HashMap<>();

            boolean isBlacklisted = checkBlacklist(upiId);
            response.put("blacklisted", isBlacklisted);

            double mlScore = predictFraud(upiId, amount, type);
            double aiScore = aiAnomalyDetection(upiId, amount, type);
            double behaviorScore = behavioralAnalysis(upiId, amount);

            double finalScore = (mlScore * 0.4) + (aiScore * 0.4) + (behaviorScore * 0.2);

            response.put("mlScore", Math.round(mlScore * 100) / 100.0);
            response.put("aiScore", Math.round(aiScore * 100) / 100.0);
            response.put("behaviorScore", Math.round(behaviorScore * 100) / 100.0);
            response.put("fraudProbability", Math.round(finalScore * 100) / 100.0);

            boolean isSuspicious = isBlacklisted || finalScore > 0.6;
            response.put("suspicious", isSuspicious);
            response.put("recommendation", isSuspicious ? "BLOCK" : "ALLOW");

            List<String> reasons = new ArrayList<>();
            if (isBlacklisted) reasons.add("UPI ID is blacklisted");
            if (mlScore > 0.7) reasons.add("ML model detected suspicious pattern");
            if (aiScore > 0.7) reasons.add("AI detected anomaly");
            if (behaviorScore > 0.7) reasons.add("Unusual behavior pattern");
            if (amount > 50000) reasons.add("High transaction amount");
            response.put("reasons", reasons);

            saveTransaction(upiId, amount, type, isSuspicious ? "BLOCKED" : "SUCCESS");
            updateTransactionHistory(upiId, amount, type);

            response.put("upiId", upiId);
            response.put("amount", amount);
            response.put("type", type);
            response.put("timestamp", LocalDateTime.now().toString());

            System.out.println("Result: " + (isSuspicious ? "BLOCKED" : "ALLOWED") + " (Score: " + finalScore + ")");
            return gson.toJson(response);
        } catch (Exception e) {
            System.err.println("Check transaction error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleGetTransactions(Request req, Response res) {
        System.out.println("Get transactions request received");
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement()) {

            // First check count
            ResultSet countRs = stmt.executeQuery("SELECT COUNT(*) FROM transactions");
            if (countRs.next()) {
                System.out.println("Total transactions in DB: " + countRs.getInt(1));
            }

            // Now get transactions
            ResultSet rs = stmt.executeQuery(
                    "SELECT * FROM transactions ORDER BY timestamp DESC LIMIT 100");

            List<Map<String, Object>> transactions = new ArrayList<>();
            while (rs.next()) {
                Map<String, Object> txn = new HashMap<>();
                txn.put("id", rs.getInt("id"));
                txn.put("upiId", rs.getString("upi_id"));
                txn.put("amount", rs.getDouble("amount"));
                txn.put("type", rs.getString("type"));
                txn.put("status", rs.getString("status"));
                txn.put("timestamp", rs.getTimestamp("timestamp").toString());
                transactions.add(txn);
            }

            System.out.println("Returning " + transactions.size() + " transactions");
            return gson.toJson(transactions);
        } catch (Exception e) {
            System.err.println("Get transactions error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleSearchTransactions(Request req, Response res) {
        System.out.println("Search transactions request received");
        String searchQuery = req.queryParams("q");
        String filterType = req.queryParams("type");
        String filterStatus = req.queryParams("status");

        System.out.println("Search params - q:" + searchQuery + " type:" + filterType + " status:" + filterStatus);

        try (Connection conn = getConnection()) {
            StringBuilder query = new StringBuilder("SELECT * FROM transactions WHERE 1=1");
            List<Object> params = new ArrayList<>();

            if (searchQuery != null && !searchQuery.trim().isEmpty()) {
                query.append(" AND (upi_id LIKE ? OR CAST(amount AS CHAR) LIKE ?)");
                params.add("%" + searchQuery + "%");
                params.add("%" + searchQuery + "%");
            }

            if (filterType != null && !filterType.isEmpty() && !filterType.equals("ALL")) {
                query.append(" AND type = ?");
                params.add(filterType);
            }

            if (filterStatus != null && !filterStatus.isEmpty() && !filterStatus.equals("ALL")) {
                query.append(" AND status = ?");
                params.add(filterStatus);
            }

            query.append(" ORDER BY timestamp DESC LIMIT 100");

            try (PreparedStatement stmt = conn.prepareStatement(query.toString())) {
                for (int i = 0; i < params.size(); i++) {
                    stmt.setObject(i + 1, params.get(i));
                }

                ResultSet rs = stmt.executeQuery();
                List<Map<String, Object>> transactions = new ArrayList<>();

                while (rs.next()) {
                    Map<String, Object> txn = new HashMap<>();
                    txn.put("id", rs.getInt("id"));
                    txn.put("upiId", rs.getString("upi_id"));
                    txn.put("amount", rs.getDouble("amount"));
                    txn.put("type", rs.getString("type"));
                    txn.put("status", rs.getString("status"));
                    txn.put("timestamp", rs.getTimestamp("timestamp").toString());
                    transactions.add(txn);
                }

                System.out.println("Found " + transactions.size() + " matching transactions");
                return gson.toJson(transactions);
            }
        } catch (Exception e) {
            System.err.println("Search error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleGetBlacklist(Request req, Response res) {
        System.out.println("Get blacklist request received");
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT * FROM blacklist ORDER BY id DESC")) {

            List<Map<String, Object>> blacklist = new ArrayList<>();
            while (rs.next()) {
                Map<String, Object> entry = new HashMap<>();
                entry.put("id", rs.getInt("id"));
                entry.put("upiId", rs.getString("upi_id"));
                blacklist.add(entry);
            }
            System.out.println("Returning " + blacklist.size() + " blacklisted IDs");
            return gson.toJson(blacklist);
        } catch (Exception e) {
            System.err.println("Get blacklist error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleAddToBlacklist(Request req, Response res) {
        System.out.println("Add to blacklist request received");
        try {
            Map<String, String> body = gson.fromJson(req.body(), Map.class);
            String upiId = body.get("upiId");
            System.out.println("Adding to blacklist: " + upiId);

            try (Connection conn = getConnection();
                 PreparedStatement stmt = conn.prepareStatement(
                         "INSERT IGNORE INTO blacklist (upi_id) VALUES (?)")) {
                stmt.setString(1, upiId);
                stmt.executeUpdate();
                return gson.toJson(Map.of("success", true, "message", "Added to blacklist"));
            }
        } catch (Exception e) {
            System.err.println("Add blacklist error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleRemoveFromBlacklist(Request req, Response res) {
        String upiId = req.params(":upiId");
        System.out.println("Remove from blacklist request: " + upiId);
        try {
            try (Connection conn = getConnection();
                 PreparedStatement stmt = conn.prepareStatement(
                         "DELETE FROM blacklist WHERE upi_id = ?")) {
                stmt.setString(1, upiId);
                stmt.executeUpdate();
                return gson.toJson(Map.of("success", true, "message", "Removed from blacklist"));
            }
        } catch (Exception e) {
            System.err.println("Remove blacklist error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static String handleGetStats(Request req, Response res) {
        System.out.println("Get stats request received");
        try (Connection conn = getConnection()) {
            Map<String, Object> stats = new HashMap<>();

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT COUNT(*) as count FROM transactions")) {
                if (rs.next()) stats.put("totalTransactions", rs.getInt("count"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT COUNT(*) as count FROM transactions WHERE status = 'BLOCKED'")) {
                if (rs.next()) stats.put("blockedTransactions", rs.getInt("count"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT COUNT(*) as count FROM transactions WHERE status = 'SUCCESS'")) {
                if (rs.next()) stats.put("successfulTransactions", rs.getInt("count"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT COALESCE(SUM(amount), 0) as total FROM transactions")) {
                if (rs.next()) stats.put("totalAmount", rs.getDouble("total"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE status = 'BLOCKED'")) {
                if (rs.next()) stats.put("blockedAmount", rs.getDouble("total"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT COUNT(*) as count FROM blacklist")) {
                if (rs.next()) stats.put("blacklistedUsers", rs.getInt("count"));
            }

            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT COUNT(*) as count FROM users")) {
                if (rs.next()) stats.put("totalUsers", rs.getInt("count"));
            }

            System.out.println("Stats: " + stats);
            return gson.toJson(stats);
        } catch (Exception e) {
            System.err.println("Get stats error: " + e.getMessage());
            e.printStackTrace();
            res.status(500);
            return gson.toJson(Map.of("error", e.getMessage()));
        }
    }

    private static boolean checkBlacklist(String upiId) throws SQLException {
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                     "SELECT COUNT(*) FROM blacklist WHERE upi_id = ?")) {
            stmt.setString(1, upiId);
            ResultSet rs = stmt.executeQuery();
            return rs.next() && rs.getInt(1) > 0;
        }
    }

    private static void saveTransaction(String upiId, double amount, String type, String status)
            throws SQLException {
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO transactions (upi_id, amount, type, status) VALUES (?, ?, ?, ?)")) {
            stmt.setString(1, upiId);
            stmt.setDouble(2, amount);
            stmt.setString(3, type);
            stmt.setString(4, status);
            stmt.executeUpdate();
            System.out.println("Transaction saved: " + upiId + " - ₹" + amount + " - " + status);
        }
    }

    private static void updateTransactionHistory(String upiId, double amount, String type) {
        TransactionRecord record = new TransactionRecord(upiId, amount, type, LocalDateTime.now());
        userTransactionHistory.computeIfAbsent(upiId, k -> new ArrayList<>()).add(record);

        List<TransactionRecord> history = userTransactionHistory.get(upiId);
        if (history.size() > 50) {
            history.remove(0);
        }
    }

    private static double behavioralAnalysis(String upiId, double amount) {
        List<TransactionRecord> history = userTransactionHistory.get(upiId);
        if (history == null || history.size() < 3) return 0.3;

        double suspicionScore = 0.0;

        double avgAmount = history.stream().mapToDouble(t -> t.amount).average().orElse(0);

        if (amount > avgAmount * 3) suspicionScore += 0.3;
        if (amount > avgAmount * 5) suspicionScore += 0.2;

        long recentCount = history.stream()
                .filter(t -> ChronoUnit.MINUTES.between(t.timestamp, LocalDateTime.now()) < 10)
                .count();

        if (recentCount > 5) suspicionScore += 0.3;
        if (recentCount > 10) suspicionScore += 0.2;

        return Math.min(suspicionScore, 1.0);
    }

    private static double aiAnomalyDetection(String upiId, double amount, String type) {
        double anomalyScore = 0.0;

        if (amount % 1000 == 0 && amount >= 10000) anomalyScore += 0.2;

        String lowerUpi = upiId.toLowerCase();
        if (lowerUpi.contains("test") || lowerUpi.contains("fake") ||
                lowerUpi.contains("temp") || lowerUpi.matches(".*\\d{5,}.*")) {
            anomalyScore += 0.3;
        }

        if (type.equals("TRANSFER") && amount > 25000) anomalyScore += 0.2;
        if (type.equals("MERCHANT_PAY") && amount > 50000) anomalyScore += 0.3;

        int hour = LocalDateTime.now().getHour();
        if (hour >= 0 && hour <= 5) anomalyScore += 0.2;

        return Math.min(anomalyScore, 1.0);
    }

    private static void trainEnhancedModel() throws Exception {
        ArrayList<Attribute> attributes = new ArrayList<>();
        attributes.add(new Attribute("amount"));

        ArrayList<String> typeValues = new ArrayList<>();
        typeValues.add("PAYMENT");
        typeValues.add("BILL_PAY");
        typeValues.add("TRANSFER");
        typeValues.add("RECHARGE");
        typeValues.add("MERCHANT_PAY");
        attributes.add(new Attribute("type", typeValues));
        attributes.add(new Attribute("upiIdHash"));
        attributes.add(new Attribute("hourOfDay"));

        ArrayList<String> classValues = new ArrayList<>();
        classValues.add("safe");
        classValues.add("fraud");
        attributes.add(new Attribute("class", classValues));

        Instances dataset = new Instances("EnhancedTransactionData", attributes, 0);
        dataset.setClassIndex(4);

        addEnhancedInstance(dataset, 500, "PAYMENT", 45, 14, "safe");
        addEnhancedInstance(dataset, 1000, "BILL_PAY", 32, 10, "safe");
        addEnhancedInstance(dataset, 2500, "TRANSFER", 23, 16, "safe");
        addEnhancedInstance(dataset, 200, "RECHARGE", 67, 12, "safe");
        addEnhancedInstance(dataset, 5000, "MERCHANT_PAY", 54, 15, "safe");
        addEnhancedInstance(dataset, 750, "PAYMENT", 29, 18, "safe");
        addEnhancedInstance(dataset, 1500, "BILL_PAY", 41, 11, "safe");

        addEnhancedInstance(dataset, 50000, "TRANSFER", 89, 2, "fraud");
        addEnhancedInstance(dataset, 75000, "MERCHANT_PAY", 92, 3, "fraud");
        addEnhancedInstance(dataset, 100000, "TRANSFER", 87, 1, "fraud");
        addEnhancedInstance(dataset, 25000, "PAYMENT", 91, 23, "fraud");
        addEnhancedInstance(dataset, 60000, "TRANSFER", 88, 4, "fraud");
        addEnhancedInstance(dataset, 45000, "MERCHANT_PAY", 95, 2, "fraud");

        model = new Logistic();
        model.buildClassifier(dataset);
    }

    private static void addEnhancedInstance(Instances dataset, double amount, String type,
                                            double upiHash, int hour, String label) {
        Instance inst = new DenseInstance(5);
        inst.setDataset(dataset);
        inst.setValue(0, amount);
        inst.setValue(1, type);
        inst.setValue(2, upiHash);
        inst.setValue(3, hour);
        inst.setValue(4, label);
        dataset.add(inst);
    }

    private static double predictFraud(String upiId, double amount, String type) {
        try {
            ArrayList<Attribute> attributes = new ArrayList<>();
            attributes.add(new Attribute("amount"));

            ArrayList<String> typeValues = new ArrayList<>();
            typeValues.add("PAYMENT");
            typeValues.add("BILL_PAY");
            typeValues.add("TRANSFER");
            typeValues.add("RECHARGE");
            typeValues.add("MERCHANT_PAY");
            attributes.add(new Attribute("type", typeValues));
            attributes.add(new Attribute("upiIdHash"));
            attributes.add(new Attribute("hourOfDay"));

            ArrayList<String> classValues = new ArrayList<>();
            classValues.add("safe");
            classValues.add("fraud");
            attributes.add(new Attribute("class", classValues));

            Instances dataset = new Instances("Test", attributes, 0);
            dataset.setClassIndex(4);

            Instance inst = new DenseInstance(5);
            inst.setDataset(dataset);
            inst.setValue(0, amount);
            inst.setValue(1, type);
            inst.setValue(2, Math.abs(upiId.hashCode()) % 100);
            inst.setValue(3, LocalDateTime.now().getHour());

            double[] distribution = model.distributionForInstance(inst);
            return distribution[1];
        } catch (Exception e) {
            System.err.println("Prediction error: " + e.getMessage());
            return amount > 20000 ? 0.7 : 0.3;
        }
    }

    private static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
    }
}