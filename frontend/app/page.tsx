'use client'

import React, { useState, useEffect } from 'react';
import { AlertCircle, Wallet, TrendingUp, Gavel } from 'lucide-react';
import { showConnect, openContractCall, UserSession, AppConfig } from '@stacks/connect';
import { StacksTestnet } from '@stacks/network';
import { stringUtf8CV, uintCV, principalCV, PostConditionMode, ClarityValue } from '@stacks/transactions';

const CONTRACT_ADDRESS = 'ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E';

const StacksBuilderDApp = () => {
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState('');
  const [activeTab, setActiveTab] = useState('staking');
  const [txStatus, setTxStatus] = useState('');
  const [userSession] = useState(() => {
    const appConfig = new AppConfig(['store_write', 'publish_data']);
    return new UserSession({ appConfig });
  });

  useEffect(() => {
    if (userSession.isUserSignedIn()) {
      const userData = userSession.loadUserData();
      setConnected(true);
      setAddress(userData.profile.stxAddress.testnet || userData.profile.stxAddress.mainnet);
    }
  }, [userSession]);

  const connectWallet = async () => {
    showConnect({
      appDetails: {
        name: 'Stacks Builder DApp',
        icon: typeof window !== 'undefined' ? window.location.origin + '/next.svg' : ''
      },
      redirectTo: '/',
      onFinish: () => {
        const userData = userSession.loadUserData();
        setConnected(true);
        setAddress(userData.profile.stxAddress.testnet || userData.profile.stxAddress.mainnet);
        setTxStatus('Wallet connected successfully!');
      },
      userSession: userSession,
    });
  };

  const callContract = async (
    contractName: string,
    functionName: string,
    args: ClarityValue[]
  ) => {
    if (!userSession.isUserSignedIn()) {
      setTxStatus('Please connect your wallet first');
      return;
    }

    try {
      const txOptions = {
        contractAddress: CONTRACT_ADDRESS,
        contractName: contractName,
        functionName: functionName,
        functionArgs: args,
        network: new StacksTestnet(),
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data: any) => {
          setTxStatus(`Transaction submitted: ${data.txId}`);
        },
        onCancel: () => {
          setTxStatus('Transaction cancelled');
        }
      };
      await openContractCall(txOptions);
    } catch (error) {
      setTxStatus(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const StakingInterface = () => {
    const [stakeAmount, setStakeAmount] = useState('');
    
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-6 rounded-lg text-white shadow-lg">
          <TrendingUp className="w-8 h-8 mb-2" />
          <h3 className="text-xl font-bold">Token Staking</h3>
          <p className="text-sm opacity-90">Earn rewards by staking your tokens</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg border-2 border-gray-200">
          <label className="block text-sm font-semibold mb-2">Stake Amount (STX)</label>
          <input
            type="number"
            value={stakeAmount}
            onChange={(e) => setStakeAmount(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-4"
            placeholder="Enter amount..."
          />
          
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button 
              onClick={() => setStakeAmount('500000')}
              className="p-2 bg-gray-100 rounded hover:bg-gray-200 text-sm"
            >
              500K (100%)
            </button>
            <button 
              onClick={() => setStakeAmount('750000')}
              className="p-2 bg-blue-100 rounded hover:bg-blue-200 text-sm"
            >
              750K (125%)
            </button>
            <button 
              onClick={() => setStakeAmount('1000000')}
              className="p-2 bg-cyan-100 rounded hover:bg-cyan-200 text-sm"
            >
              1M (150%)
            </button>
          </div>
          
          <button
            onClick={() => callContract('staking-contract', 'stake', [uintCV(Number(stakeAmount))])}
            disabled={!connected || !stakeAmount}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white p-3 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
          >
            {connected ? 'Stake Tokens' : 'Connect Wallet First'}
          </button>

          <button
            onClick={() => callContract('staking-contract', 'unstake', [])}
            disabled={!connected}
            className="w-full mt-2 bg-gradient-to-r from-red-600 to-orange-600 text-white p-3 rounded-lg font-semibold hover:from-red-700 hover:to-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
          >
            Unstake and Claim Rewards
          </button>
        </div>
        
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-semibold mb-2">Your Staking Stats</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Staked Amount</p>
              <p className="text-lg font-bold">0 STX</p>
            </div>
            <div>
              <p className="text-gray-600">Rewards Earned</p>
              <p className="text-lg font-bold text-green-600">0 STX</p>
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
    const [deadline, setDeadline] = useState('');
    const [description, setDescription] = useState('');
    
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-green-600 to-emerald-500 p-6 rounded-lg text-white shadow-lg">
          <Gavel className="w-8 h-8 mb-2" />
          <h3 className="text-xl font-bold">Secure Escrow</h3>
          <p className="text-sm opacity-90">Safe transactions with dispute resolution</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg border-2 border-gray-200">
          <h4 className="font-semibold mb-4">Create Escrow</h4>
          
          <label className="block text-sm font-semibold mb-2">Seller Address</label>
          <input
            value={seller}
            onChange={(e) => setSeller(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-3"
            placeholder="SP2..."
          />
          
          <label className="block text-sm font-semibold mb-2">Arbiter Address</label>
          <input
            value={arbiter}
            onChange={(e) => setArbiter(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-3"
            placeholder="SP2..."
          />
          
          <label className="block text-sm font-semibold mb-2">Amount (STX)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-3"
            placeholder="Enter amount..."
          />
          
          <label className="block text-sm font-semibold mb-2">Deadline (blocks)</label>
          <input
            type="number"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-3"
            placeholder="e.g. 1000"
          />
          
          <label className="block text-sm font-semibold mb-2">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg mb-4"
            rows={2}
            placeholder="What is this escrow for?"
          />
          
          <button
            onClick={() => callContract('escrow-contract', 'create-escrow', [
              principalCV(seller),
              principalCV(arbiter),
              uintCV(Number(amount)),
              uintCV(Number(deadline)),
              stringUtf8CV(description)
            ])}
            disabled={!connected || !seller || !arbiter || !amount || !deadline}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white p-3 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
          >
            Create Escrow
          </button>
        </div>
        
        <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-1" />
            <div>
              <h5 className="font-semibold text-yellow-900">Active Escrow</h5>
              <p className="text-sm text-yellow-800 mb-2">Waiting for seller delivery</p>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700">
                  Mark Delivered
                </button>
                <button className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700">
                  Dispute
                </button>
              </div>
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                Stacks Builder DApp
              </h1>
              <p className="text-gray-600 text-sm">Using @stacks/connect & @stacks/transactions</p>
            </div>
            
            <button
              onClick={connectWallet}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                connected
                  ? 'bg-green-500 text-white shadow-md'
                  : 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:shadow-lg hover:from-blue-700 hover:to-cyan-700'
              }`}
            >
              <Wallet className="w-5 h-5" />
              {connected ? address.substring(0, 8) + '...' : 'Connect Wallet'}
            </button>
          </div>
          
          {txStatus && (
            <div className="mt-4 p-3 bg-blue-50 border-2 border-blue-200 rounded-lg text-sm">
              <p className="text-blue-900">{txStatus}</p>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-lg p-2 mb-6">
          <div className="flex gap-2">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          {activeTab === 'staking' && <StakingInterface />}
          {activeTab === 'escrow' && <EscrowInterface />}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-gray-600">
          <p>🏆 Built for Stacks Builder Challenges Week 1 - Clarity 4</p>
          <p className="text-xs mt-1">Demonstrating staking and escrow contracts + @stacks/connect integration</p>
        </div>
      </div>
    </div>
  );
};

export default function Page() {
  return <StacksBuilderDApp />;
}
