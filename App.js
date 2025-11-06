import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, XCircle, Activity, DollarSign, Shield, TrendingUp, Users, BarChart3, LogOut, RefreshCw, Search, UserPlus, ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';

const API_BASE_URL = 'http://localhost:4567';

export default function UPIFraudDetection() {
  const [activeTab, setActiveTab] = useState('check');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [username, setUsername] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [signupForm, setSignupForm] = useState({ username: '', password: '', email: '', confirmPassword: '' });
  const [transactionForm, setTransactionForm] = useState({
    upiId: '',
    amount: '',
    type: 'PAYMENT'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [checkResult, setCheckResult] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [newBlacklistId, setNewBlacklistId] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Feedback state
  const [feedbackStats, setFeedbackStats] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');

  const transactionTypes = ['PAYMENT', 'BILL_PAY', 'TRANSFER', 'RECHARGE', 'MERCHANT_PAY'];

  useEffect(() => {
    if (isAuthenticated && activeTab === 'transactions') {
      fetchTransactions();
    }
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'blacklist') {
      fetchBlacklist();
    }
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'stats') {
      fetchStats();
      fetchFeedbackStats();
    }
  }, [isAuthenticated, activeTab]);

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (signupForm.password !== signupForm.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: signupForm.username,
          password: signupForm.password,
          email: signupForm.email
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setShowSignup(false);
        setError('');
        alert('Account created successfully! Please login.');
        setSignupForm({ username: '', password: '', email: '', confirmPassword: '' });
      } else {
        setError(data.message || 'Signup failed');
      }
    } catch (err) {
      setError('Connection error. Make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });

      const data = await response.json();
      
      if (data.success) {
        setIsAuthenticated(true);
        setUsername(data.username);
        setError('');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Connection error. Make sure the backend server is running on port 4567.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUsername('');
    setLoginForm({ username: '', password: '' });
    setActiveTab('check');
  };

  const handleCheckTransaction = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setCheckResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId: transactionForm.upiId,
          amount: parseFloat(transactionForm.amount),
          type: transactionForm.type
        })
      });

      const data = await response.json();
      setCheckResult(data);
      setTransactionForm({ upiId: '', amount: '', type: 'PAYMENT' });
    } catch (err) {
      setError('Failed to check transaction. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/transactions`);
      const data = await response.json();
      setTransactions(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const searchTransactions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (filterType !== 'ALL') params.append('type', filterType);
      if (filterStatus !== 'ALL') params.append('status', filterStatus);

      const response = await fetch(`${API_BASE_URL}/transactions/search?${params}`);
      const data = await response.json();
      setTransactions(data);
      setError('');
    } catch (err) {
      setError('Failed to search transactions');
    } finally {
      setLoading(false);
    }
  };

  const fetchBlacklist = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/blacklist`);
      const data = await response.json();
      setBlacklist(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch blacklist');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      const data = await response.json();
      setStats(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch statistics');
    } finally {
      setLoading(false);
    }
  };

  const fetchFeedbackStats = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/feedback/stats`);
      const data = await response.json();
      setFeedbackStats(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch feedback statistics');
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async (feedbackType) => {
    try {
      const response = await fetch(`${API_BASE_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: selectedTransaction.id,
          feedbackType: feedbackType,
          comment: feedbackComment
        })
      });

      if (response.ok) {
        alert('Feedback submitted successfully!');
        setShowFeedbackModal(false);
        setFeedbackComment('');
        setSelectedTransaction(null);
        fetchTransactions();
        if (activeTab === 'stats') {
          fetchFeedbackStats();
        }
      } else {
        setError('Failed to submit feedback');
      }
    } catch (err) {
      setError('Error submitting feedback: ' + err.message);
    }
  };

  const addToBlacklist = async () => {
    if (!newBlacklistId.trim()) return;

    try {
      const response = await fetch(`${API_BASE_URL}/blacklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upiId: newBlacklistId })
      });

      if (response.ok) {
        fetchBlacklist();
        setNewBlacklistId('');
        setError('');
      }
    } catch (err) {
      setError('Failed to add to blacklist');
    }
  };

  const removeFromBlacklist = async (upiId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/blacklist/${encodeURIComponent(upiId)}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchBlacklist();
        setError('');
      }
    } catch (err) {
      setError('Failed to remove from blacklist');
    }
  };

  if (!isAuthenticated) {
    if (showSignup) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
            <div className="flex items-center justify-center mb-6">
              <UserPlus className="w-12 h-12 text-indigo-600 mr-3" />
              <h1 className="text-3xl font-bold text-gray-800">Create Account</h1>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                <input
                  type="text"
                  value={signupForm.username}
                  onChange={(e) => setSignupForm({ ...signupForm, username: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="Choose a username"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={signupForm.email}
                  onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={signupForm.password}
                  onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="Create a password"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={signupForm.confirmPassword}
                  onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                  onKeyPress={(e) => e.key === 'Enter' && handleSignup(e)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="Confirm your password"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  {error}
                </div>
              )}

              <button
                onClick={handleSignup}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 font-medium"
              >
                {loading ? 'Creating Account...' : 'Sign Up'}
              </button>

              <button
                onClick={() => setShowSignup(false)}
                className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition font-medium"
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="flex items-center justify-center mb-6">
            <Shield className="w-12 h-12 text-indigo-600 mr-3" />
            <h1 className="text-3xl font-bold text-gray-800">UPI Fraud Detection</h1>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
              <input
                type="text"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="Enter username"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin(e)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="Enter password"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                <AlertCircle className="w-5 h-5 mr-2" />
                {error}
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 font-medium"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <button
              onClick={() => setShowSignup(true)}
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition font-medium flex items-center justify-center"
            >
              <UserPlus className="w-5 h-5 mr-2" />
              Create New Account
            </button>

            <p className="text-sm text-gray-600 text-center mt-4">
              Test account: <strong>admin</strong> / <strong>admin</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Shield className="w-8 h-8 text-indigo-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-800">UPI Fraud Detection with AI</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">Welcome, <strong>{username}</strong></span>
              <button
                onClick={handleLogout}
                className="flex items-center px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="flex border-b overflow-x-auto">
            <button
              onClick={() => setActiveTab('check')}
              className={`flex-1 px-6 py-4 font-medium transition whitespace-nowrap ${
                activeTab === 'check'
                  ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Activity className="w-5 h-5 inline mr-2" />
              Check Transaction
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`flex-1 px-6 py-4 font-medium transition whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <DollarSign className="w-5 h-5 inline mr-2" />
              Transactions
            </button>
            <button
              onClick={() => setActiveTab('blacklist')}
              className={`flex-1 px-6 py-4 font-medium transition whitespace-nowrap ${
                activeTab === 'blacklist'
                  ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Users className="w-5 h-5 inline mr-2" />
              Blacklist
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex-1 px-6 py-4 font-medium transition whitespace-nowrap ${
                activeTab === 'stats'
                  ? 'bg-indigo-50 text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <BarChart3 className="w-5 h-5 inline mr-2" />
              Statistics
            </button>
          </div>

          <div className="p-6">
            {error && activeTab !== 'check' && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center mb-4">
                <AlertCircle className="w-5 h-5 mr-2" />
                {error}
              </div>
            )}

            {activeTab === 'check' && (
              <div className="max-w-2xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">AI-Powered Fraud Detection</h2>
                </div>
                
                <div className="space-y-4 mb-8">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">UPI ID</label>
                    <input
                      type="text"
                      value={transactionForm.upiId}
                      onChange={(e) => setTransactionForm({ ...transactionForm, upiId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      placeholder="user@oksbi"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={transactionForm.amount}
                      onChange={(e) => setTransactionForm({ ...transactionForm, amount: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      placeholder="1000.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Transaction Type</label>
                    <select
                      value={transactionForm.type}
                      onChange={(e) => setTransactionForm({ ...transactionForm, type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      {transactionTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                      <AlertCircle className="w-5 h-5 mr-2" />
                      {error}
                    </div>
                  )}

                  <button
                    onClick={handleCheckTransaction}
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 font-medium"
                  >
                    {loading ? 'Analyzing...' : 'Analyze Transaction'}
                  </button>
                </div>

                {checkResult && (
                  <div className={`p-6 rounded-lg border-2 ${
                    checkResult.suspicious 
                      ? 'bg-red-50 border-red-300' 
                      : 'bg-green-50 border-green-300'
                  }`}>
                    <div className="flex items-center mb-4">
                      {checkResult.suspicious ? (
                        <XCircle className="w-8 h-8 text-red-600 mr-3" />
                      ) : (
                        <CheckCircle className="w-8 h-8 text-green-600 mr-3" />
                      )}
                      <h3 className={`text-xl font-bold ${
                        checkResult.suspicious ? 'text-red-800' : 'text-green-800'
                      }`}>
                        {checkResult.suspicious ? '⚠️ Transaction Blocked' : '✅ Transaction Safe'}
                      </h3>
                    </div>

                    <div className="space-y-3 text-sm mb-4">
                      <div className="flex justify-between">
                        <span className="font-medium">UPI ID:</span>
                        <span className="font-mono">{checkResult.upiId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium">Amount:</span>
                        <span>₹{checkResult.amount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium">Type:</span>
                        <span>{checkResult.type}</span>
                      </div>
                      
                      <div className="border-t pt-3 mt-3">
                        <h4 className="font-bold mb-2">AI Analysis Scores:</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span>ML Model Score:</span>
                            <div className="flex items-center">
                              <div className="w-24 h-2 bg-gray-200 rounded-full mr-2">
                                <div className={`h-2 rounded-full ${checkResult.mlScore > 0.6 ? 'bg-red-500' : 'bg-green-500'}`} 
                                     style={{width: `${checkResult.mlScore * 100}%`}}></div>
                              </div>
                              <span className="font-bold">{(checkResult.mlScore * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>AI Anomaly Score:</span>
                            <div className="flex items-center">
                              <div className="w-24 h-2 bg-gray-200 rounded-full mr-2">
                                <div className={`h-2 rounded-full ${checkResult.aiScore > 0.6 ? 'bg-red-500' : 'bg-green-500'}`} 
                                     style={{width: `${checkResult.aiScore * 100}%`}}></div>
                              </div>
                              <span className="font-bold">{(checkResult.aiScore * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>Behavior Score:</span>
                            <div className="flex items-center">
                              <div className="w-24 h-2 bg-gray-200 rounded-full mr-2">
                                <div className={`h-2 rounded-full ${checkResult.behaviorScore > 0.6 ? 'bg-red-500' : 'bg-green-500'}`} 
                                     style={{width: `${checkResult.behaviorScore * 100}%`}}></div>
                              </div>
                              <span className="font-bold">{(checkResult.behaviorScore * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between border-t pt-3">
                        <span className="font-medium text-lg">Final Fraud Probability:</span>
                        <span className={`font-bold text-lg ${checkResult.fraudProbability > 0.6 ? 'text-red-600' : 'text-green-600'}`}>
                          {(checkResult.fraudProbability * 100).toFixed(1)}%
                        </span>
                      </div>
                      
                      <div className="flex justify-between">
                        <span className="font-medium">Blacklisted:</span>
                        <span className={checkResult.blacklisted ? 'text-red-600 font-bold' : 'text-green-600'}>
                          {checkResult.blacklisted ? 'Yes ⚠️' : 'No ✓'}
                        </span>
                      </div>
                      
                      {checkResult.reasons && checkResult.reasons.length > 0 && (
                        <div className="border-t pt-3">
                          <h4 className="font-bold mb-2">Fraud Indicators:</h4>
                          <ul className="list-disc list-inside space-y-1">
                            {checkResult.reasons.map((reason, idx) => (
                              <li key={idx} className="text-red-700">{reason}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'transactions' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">Transaction History</h2>
                  <button
                    onClick={fetchTransactions}
                    disabled={loading}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <div className="mb-6 space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && searchTransactions()}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        placeholder="Search by UPI ID or amount..."
                      />
                    </div>
                    <button
                      onClick={searchTransactions}
                      className="flex items-center px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                    >
                      <Search className="w-4 h-4 mr-2" />
                      Search
                    </button>
                  </div>

                  <div className="flex gap-4">
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="ALL">All Types</option>
                      {transactionTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="ALL">All Status</option>
                      <option value="SUCCESS">Success</option>
                      <option value="BLOCKED">Blocked</option>
                    </select>

                    <button
                      onClick={searchTransactions}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">UPI ID</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Feedback</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {transactions.map((txn) => (
                        <tr key={txn.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">{txn.id}</td>
                          <td className="px-4 py-3 text-sm font-mono">{txn.upiId}</td>
                          <td className="px-4 py-3 text-sm">₹{txn.amount.toFixed(2)}</td>
                          <td className="px-4 py-3 text-sm">{txn.type}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              txn.status === 'BLOCKED' 
                                ? 'bg-red-100 text-red-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {txn.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">{txn.timestamp}</td>
                          <td className="px-4 py-3 text-sm">
                            {txn.has_feedback ? (
                              <span className={`flex items-center gap-1 ${
                                txn.feedback_type === 'CORRECT' ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {txn.feedback_type === 'CORRECT' ? 
                                  <ThumbsUp className="w-4 h-4" /> : 
                                  <ThumbsDown className="w-4 h-4" />
                                }
                                <span className="text-xs">{txn.feedback_type}</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedTransaction(txn);
                                  setShowFeedbackModal(true);
                                }}
                                className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition text-xs"
                              >
                                <MessageSquare className="w-4 h-4" />
                                Feedback
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {transactions.length === 0 && !loading && (
                    <div className="text-center py-8 text-gray-500">No transactions found</div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'blacklist' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">Blacklisted UPI IDs</h2>
                  <button
                    onClick={fetchBlacklist}
                    disabled={loading}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    value={newBlacklistId}
                    onChange={(e) => setNewBlacklistId(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToBlacklist()}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter UPI ID to blacklist"
                  />
                  <button
                    onClick={addToBlacklist}
                    className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                  >
                    Add to Blacklist
                  </button>
                </div>

                <div className="space-y-2">
                  {blacklist.map((entry) => (
                    <div key={entry.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <span className="font-mono">{entry.upiId}</span>
                      <button
                        onClick={() => removeFromBlacklist(entry.upiId)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {blacklist.length === 0 && !loading && (
                    <div className="text-center py-8 text-gray-500">No blacklisted UPI IDs</div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'stats' && stats && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">System Statistics</h2>
                  <button
                    onClick={() => {
                      fetchStats();
                      fetchFeedbackStats();
                    }}
                    disabled={loading}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <DollarSign className="w-8 h-8 text-blue-600" />
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Total Transactions</h3>
                    <p className="text-3xl font-bold text-gray-800">{stats.totalTransactions}</p>
                  </div>

                  <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                    <div className="flex items-center justify-between mb-2">
                      <CheckCircle className="w-8 h-8 text-green-600" />
                      <Activity className="w-5 h-5 text-green-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Successful</h3>
                    <p className="text-3xl font-bold text-gray-800">{stats.successfulTransactions}</p>
                  </div>

                  <div className="bg-red-50 p-6 rounded-lg border border-red-200">
                    <div className="flex items-center justify-between mb-2">
                      <XCircle className="w-8 h-8 text-red-600" />
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Blocked</h3>
                    <p className="text-3xl font-bold text-gray-800">{stats.blockedTransactions}</p>
                  </div>

                  <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between mb-2">
                      <Users className="w-8 h-8 text-purple-600" />
                      <Shield className="w-5 h-5 text-purple-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Blacklisted Users</h3>
                    <p className="text-3xl font-bold text-gray-800">{stats.blacklistedUsers}</p>
                  </div>

                  <div className="bg-indigo-50 p-6 rounded-lg border border-indigo-200 md:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                      <DollarSign className="w-8 h-8 text-indigo-600" />
                      <BarChart3 className="w-5 h-5 text-indigo-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Total Amount Processed</h3>
                    <p className="text-3xl font-bold text-gray-800">₹{stats.totalAmount.toFixed(2)}</p>
                  </div>

                  <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200 md:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                      <Shield className="w-8 h-8 text-yellow-600" />
                      <AlertCircle className="w-5 h-5 text-yellow-600" />
                    </div>
                    <h3 className="text-gray-600 text-sm font-medium mb-1">Amount Saved (Blocked)</h3>
                    <p className="text-3xl font-bold text-gray-800">₹{stats.blockedAmount.toFixed(2)}</p>
                  </div>
                </div>

                {/* Feedback Statistics Section */}
                {feedbackStats && (
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Model Accuracy (User Feedback)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between mb-2">
                          <MessageSquare className="w-8 h-8 text-blue-600" />
                        </div>
                        <h3 className="text-gray-600 text-sm font-medium mb-1">Total Feedback</h3>
                        <p className="text-3xl font-bold text-gray-800">{feedbackStats.totalFeedback || 0}</p>
                      </div>

                      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between mb-2">
                          <ThumbsUp className="w-8 h-8 text-green-600" />
                        </div>
                        <h3 className="text-gray-600 text-sm font-medium mb-1">Correct Predictions</h3>
                        <p className="text-3xl font-bold text-gray-800">{feedbackStats.correctPredictions || 0}</p>
                      </div>

                      <div className="bg-red-50 p-6 rounded-lg border border-red-200">
                        <div className="flex items-center justify-between mb-2">
                          <ThumbsDown className="w-8 h-8 text-red-600" />
                        </div>
                        <h3 className="text-gray-600 text-sm font-medium mb-1">Incorrect Predictions</h3>
                        <p className="text-3xl font-bold text-gray-800">{feedbackStats.incorrectPredictions || 0}</p>
                      </div>

                      <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
                        <div className="flex items-center justify-between mb-2">
                          <Activity className="w-8 h-8 text-purple-600" />
                        </div>
                        <h3 className="text-gray-600 text-sm font-medium mb-1">Accuracy</h3>
                        <p className="text-3xl font-bold text-gray-800">{feedbackStats.accuracy || 0}%</p>
                        <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-purple-600 h-2 rounded-full transition-all"
                            style={{ width: `${feedbackStats.accuracy || 0}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-xl font-bold text-gray-900">Give Feedback</h3>
              <button
                onClick={() => {
                  setShowFeedbackModal(false);
                  setFeedbackComment('');
                  setSelectedTransaction(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-600">Transaction Details:</p>
                <p className="font-semibold text-gray-900">{selectedTransaction.upiId}</p>
                <p className="text-sm text-gray-600">Amount: ₹{selectedTransaction.amount}</p>
                <p className="text-sm text-gray-600">Status: {selectedTransaction.status}</p>
              </div>

              <p className="text-sm text-gray-700 mb-4">
                Was our fraud detection accurate for this transaction?
              </p>

              <textarea
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Additional comments (optional)..."
                className="w-full border rounded-lg p-3 mb-4 text-sm"
                rows="3"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => submitFeedback('CORRECT')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition font-medium"
                >
                  <ThumbsUp className="w-5 h-5" />
                  Correct
                </button>
                <button
                  onClick={() => submitFeedback('INCORRECT')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-medium"
                >
                  <ThumbsDown className="w-5 h-5" />
                  Incorrect
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}