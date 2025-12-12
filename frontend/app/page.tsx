'use client'

import React, { useState, useEffect } from 'react';
import { AlertCircle, Wallet, TrendingUp, Gavel, ExternalLink, Loader } from 'lucide-react';
import { showConnect, openContractCall } from '@stacks/connect';
import { StacksTestnet, StacksMainnet } from '@stacks/network';
import { 
  uintCV, 
  principalCV,
  stringAsciiCV,
  PostConditionMode,
  makeStandardSTXPostCondition,
  FungibleConditionCode
} from '@stacks/transactions';
import { AppConfig, UserSession } from '@stacks/connect';

// UPDATE THESE WITH YOUR DEPLOYED ADDRESSES
const CONTRACT_ADDRESS = 'ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E'; // From your deployment
const NETWORK = new StacksTestnet(); // Use StacksMainnet() for production

const CONTRACTS = {
  STAKING: 'staking-contract',
  ESCROW: 'escrow-contract'
};

const StacksBuilderDApp = () => {
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState('');
  const [activeTab, setActiveTab] = useState('staking');
  const [txStatus, setTxStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [txId, setTxId] = useState('');
  const [userSession, setUserSession] = useState<UserSession | null>(null);

  useEffect(() => {
    const appConfig = new AppConfig(['store_write', 'publish_data']);
    const session = new UserSession({ appConfig });
    setUserSession(session);

    // Check if already connected
    try {
      if (session.isUserSignedIn()) {
        const userData = session.loadUserData();
        setConnected(true);
        setAddress(userData.profile.stxAddress.testnet);
      }
    } catch (error) {
      console.error('Error loading existing session:', error);
      // Clear invalid session data
      try {
        session.signUserOut();
      } catch (e) {
        console.error('Error signing out:', e);
      }
    }
  }, []);

  // Wallet connection using @stacks/connect
  const connectWallet = async () => {
    if (!userSession) return;
    
    try {
      setLoading(true);
      showConnect({
        appDetails: { 
          name: 'Stacks Builder DApp', 
          icon: typeof window !== 'undefined' ? window.location.origin + '/vercel.svg' : ''
        },
        redirectTo: '/',
        onFinish: () => {
          const userData = userSession.loadUserData();
          setConnected(true);
          setAddress(userData.profile.stxAddress.testnet);
          setTxStatus('✅ Wallet connected successfully!');
          setLoading(false);
        },
        onCancel: () => {
          setTxStatus('❌ Connection cancelled');
          setLoading(false);
        },
        userSession,
      });
    } catch (error: any) {
      setTxStatus('❌ Connection failed: ' + error.message);
      setLoading(false);
    }
  };

  const StakingInterface = () => {
    const [stakeAmount, setStakeAmount] = useState('');
    
    const handleStake = async () => {
      if (!stakeAmount || parseFloat(stakeAmount) <= 0) {
        setTxStatus('❌ Please enter a valid amount');
        return;
      }

      try {
        setLoading(true);
        const amountMicroStx = Math.floor(parseFloat(stakeAmount) * 1000000);
        
        const txOptions = {
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACTS.STAKING,
          functionName: 'stake',
          functionArgs: [uintCV(amountMicroStx)],
          network: NETWORK,
          postConditionMode: PostConditionMode.Deny,
          onFinish: (data: any) => {
            setTxId(data.txId);
            setTxStatus(`✅ Staking ${stakeAmount} STX... TX: ${data.txId.substring(0, 10)}...`);
            setStakeAmount('');
            setLoading(false);
          },
          onCancel: () => {
            setTxStatus('❌ Transaction cancelled');
            setLoading(false);
          }
        };
        
        await openContractCall(txOptions);
      } catch (error: any) {
        setTxStatus('❌ Transaction failed: ' + error.message);
        setLoading(false);
      }
    };

    const handleUnstake = async () => {
      try {
        setLoading(true);
        
        const txOptions = {
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACTS.STAKING,
          functionName: 'unstake',
          functionArgs: [],
          network: NETWORK,
          postConditionMode: PostConditionMode.Deny,
          onFinish: (data: any) => {
            setTxId(data.txId);
            setTxStatus(`✅ Unstaking... TX: ${data.txId.substring(0, 10)}...`);
            setLoading(false);
          },
          onCancel: () => {
            setTxStatus('❌ Transaction cancelled');
            setLoading(false);
          }
        };
        
        await openContractCall(txOptions);
      } catch (error: any) {
        setTxStatus('❌ Unstake failed: ' + error.message);
        setLoading(false);
      }
    };
    
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-6 rounded-lg text-white">
          <TrendingUp className="w-8 h-8 mb-2" />
          <h3 className="text-xl font-bold">Token Staking</h3>
          <p className="text-sm opacity-90">Earn rewards by staking your STX tokens</p>
          <p className="text-xs mt-2 opacity-75">Contract: {CONTRACTS.STAKING}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg border-2 border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <label className="block text-sm font-semibold mb-2 dark:text-white">Stake Amount (STX)</label>
          <input
            type="number"
            value={stakeAmount}
            onChange={(e) => setStakeAmount(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-4 dark:bg-gray-700 dark:text-white"
            placeholder="Enter amount (e.g., 0.5)"
            step="0.01"
            disabled={loading}
          />
          
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button 
              onClick={() => setStakeAmount('0.5')}
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-sm dark:text-white"
              disabled={loading}
            >
              0.5 STX
            </button>
            <button 
              onClick={() => setStakeAmount('0.75')}
              className="p-2 bg-blue-100 dark:bg-blue-900 rounded hover:bg-blue-200 dark:hover:bg-blue-800 text-sm dark:text-white"
              disabled={loading}
            >
              0.75 STX
            </button>
            <button 
              onClick={() => setStakeAmount('1')}
              className="p-2 bg-purple-100 dark:bg-purple-900 rounded hover:bg-purple-200 dark:hover:bg-purple-800 text-sm dark:text-white"
              disabled={loading}
            >
              1 STX
            </button>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleStake}
              disabled={!connected || !stakeAmount || loading}
              className="flex-1 bg-purple-600 text-white p-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader className="w-4 h-4 animate-spin" />}
              {connected ? 'Stake Tokens' : 'Connect Wallet First'}
            </button>
            <button
              onClick={handleUnstake}
              disabled={!connected || loading}
              className="flex-1 bg-red-600 text-white p-3 rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader className="w-4 h-4 animate-spin" />}
              Unstake
            </button>
          </div>
        </div>
        
        <div className="bg-blue-50 dark:bg-blue-900 p-4 rounded-lg">
          <h4 className="font-semibold mb-2 dark:text-white">Reward Multipliers</h4>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="bg-white dark:bg-gray-800 p-2 rounded">
              <p className="text-gray-600 dark:text-gray-300 text-xs">Basic</p>
              <p className="font-bold dark:text-white">100%</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">&lt; 0.5 STX</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-2 rounded">
              <p className="text-gray-600 dark:text-gray-300 text-xs">Good</p>
              <p className="font-bold text-blue-600">125%</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">0.5-1 STX</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-2 rounded">
              <p className="text-gray-600 dark:text-gray-300 text-xs">Premium</p>
              <p className="font-bold text-purple-600">150%</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">1+ STX</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const EscrowInterface = () => {
    const [seller, setSeller] = useState('');
    const [arbiter, setArbiter] = useState('');
    const [amount, setAmount] = useState('');
    const [deadline, setDeadline] = useState('1000');
    const [description, setDescription] = useState('');

    const handleCreateEscrow = async () => {
      if (!seller || !arbiter || !amount || !description) {
        setTxStatus('❌ Please fill all fields');
        return;
      }

      try {
        setLoading(true);
        const amountMicroStx = Math.floor(parseFloat(amount) * 1000000);
        const deadlineBlock = parseInt(deadline);
        
        const txOptions = {
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACTS.ESCROW,
          functionName: 'create-escrow',
          functionArgs: [
            principalCV(seller),
            principalCV(arbiter),
            uintCV(amountMicroStx),
            uintCV(deadlineBlock),
            stringAsciiCV(description)
          ],
          network: NETWORK,
          postConditionMode: PostConditionMode.Deny,
          onFinish: (data: any) => {
            setTxId(data.txId);
            setTxStatus(`✅ Creating escrow... TX: ${data.txId.substring(0, 10)}...`);
            setSeller('');
            setArbiter('');
            setAmount('');
            setDescription('');
            setLoading(false);
          },
          onCancel: () => {
            setTxStatus('❌ Transaction cancelled');
            setLoading(false);
          }
        };
        
        await openContractCall(txOptions);
      } catch (error: any) {
        setTxStatus('❌ Failed to create escrow: ' + error.message);
        setLoading(false);
      }
    };

    const handleFundEscrow = async (escrowId: number, amount: number) => {
      try {
        setLoading(true);
        
        const txOptions = {
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACTS.ESCROW,
          functionName: 'fund-escrow',
          functionArgs: [uintCV(escrowId)],
          network: NETWORK,
          postConditionMode: PostConditionMode.Deny,
          onFinish: (data: any) => {
            setTxId(data.txId);
            setTxStatus(`✅ Funding escrow... TX: ${data.txId.substring(0, 10)}...`);
            setLoading(false);
          },
          onCancel: () => {
            setTxStatus('❌ Transaction cancelled');
            setLoading(false);
          }
        };
        
        await openContractCall(txOptions);
      } catch (error: any) {
        setTxStatus('❌ Failed to fund escrow: ' + error.message);
        setLoading(false);
      }
    };
    
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 p-6 rounded-lg text-white">
          <Gavel className="w-8 h-8 mb-2" />
          <h3 className="text-xl font-bold">Secure Escrow</h3>
          <p className="text-sm opacity-90">Safe transactions with dispute resolution</p>
          <p className="text-xs mt-2 opacity-75">Contract: {CONTRACTS.ESCROW}</p>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border-2 border-gray-200 dark:border-gray-700">
          <h4 className="font-semibold mb-4 dark:text-white">Create Escrow</h4>
          
          <label className="block text-sm font-semibold mb-2 dark:text-white">Seller Address</label>
          <input
            value={seller}
            onChange={(e) => setSeller(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
            placeholder="ST2..."
            disabled={loading}
          />
          
          <label className="block text-sm font-semibold mb-2 dark:text-white">Arbiter Address</label>
          <input
            value={arbiter}
            onChange={(e) => setArbiter(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
            placeholder="ST3..."
            disabled={loading}
          />
          
          <label className="block text-sm font-semibold mb-2 dark:text-white">Amount (STX)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
            placeholder="Enter amount (e.g., 10)"
            step="0.01"
            disabled={loading}
          />
          
          <label className="block text-sm font-semibold mb-2 dark:text-white">Deadline (blocks from now)</label>
          <input
            type="number"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
            placeholder="e.g., 1000 (~7 days)"
            disabled={loading}
          />
          
          <label className="block text-sm font-semibold mb-2 dark:text-white">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg mb-4 dark:bg-gray-700 dark:text-white"
            rows={2}
            placeholder="What is this escrow for? (max 200 chars)"
            maxLength={200}
            disabled={loading}
          />
          
          <button
            onClick={handleCreateEscrow}
            disabled={!connected || !seller || !amount || loading}
            className="w-full bg-orange-600 text-white p-3 rounded-lg font-semibold hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader className="w-4 h-4 animate-spin" />}
            Create Escrow
          </button>
        </div>
        
        <div className="bg-yellow-50 dark:bg-yellow-900 p-4 rounded-lg border-2 border-yellow-200 dark:border-yellow-700">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-1" />
            <div className="flex-1">
              <h5 className="font-semibold text-yellow-900 dark:text-yellow-100">Escrow States</h5>
              <ul className="text-sm text-yellow-800 dark:text-yellow-200 mt-2 space-y-1">
                <li>• <strong>Pending (1)</strong>: Created, awaiting funding</li>
                <li>• <strong>Funded (2)</strong>: Funds locked, awaiting delivery</li>
                <li>• <strong>Completed (3)</strong>: Transaction successful</li>
                <li>• <strong>Disputed (4)</strong>: Awaiting arbiter decision</li>
                <li>• <strong>Cancelled (5)</strong>: Escrow cancelled/expired</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const tabs = [
    { id: 'staking', label: 'Staking', icon: TrendingUp },
    { id: 'escrow', label: 'Escrow', icon: Gavel }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-50 to-pink-100 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Stacks Builder DApp
              </h1>
              <p className="text-gray-600 dark:text-gray-300 text-sm">Real @stacks/connect & @stacks/transactions</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Network: {NETWORK instanceof StacksMainnet ? 'Mainnet' : 'Testnet'}
              </p>
            </div>
            
            <button
              onClick={connectWallet}
              disabled={loading}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                connected 
                  ? 'bg-green-500 text-white' 
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg'
              } disabled:opacity-50`}
            >
              {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Wallet className="w-5 h-5" />}
              {connected ? `${address.substring(0, 6)}...${address.substring(address.length - 4)}` : 'Connect Wallet'}
            </button>
          </div>
          
          {txStatus && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900 border-2 border-blue-200 dark:border-blue-700 rounded-lg text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="text-blue-900 dark:text-blue-100 flex-1">{txStatus}</p>
                {txId && (
                  <a 
                    href={`https://explorer.hiro.so/txid/${txId}?chain=testnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1 flex-shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span className="text-xs">View</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-2 mb-6">
          <div className="flex gap-2">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          {activeTab === 'staking' && <StakingInterface />}
          {activeTab === 'escrow' && <EscrowInterface />}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          <p className="font-semibold">🏆 Built for Stacks Builder Challenges Week 1 - Clarity 4</p>
          <p className="text-xs mt-1">2 deployed contracts + Real Stacks integration</p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
            Contract Address: {CONTRACT_ADDRESS.substring(0, 8)}...
          </p>
        </div>
      </div>
    </div>
  );
};

export default function Page() {
  return <StacksBuilderDApp />;
}