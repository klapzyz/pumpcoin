// Pumpcoin rules. The site and the block producer both read this file.
window.PUMPCOIN = {
  MINT: '',
  DECIMALS: 6,
  SITE: 'https://klapzyz.github.io/pumpcoin',
  X: '',                   // the project's X link (set when the account exists)
  BLOCK_WALLET: 'HXpHJTb3ZXjgwfGZnQ1s43Z7jybqCTjSJ9zqPBog4166',     // receives creator fees, pays miners
  SATOSHI_WALLET: 'DBWXs91jjFUeqFrUwZVdQLco42s1PL4Nya53cGkxDVvV',   // Satoshi's share, held for the pump.fun team
  GENESIS: 0,               // set at launch: the first 10-minute mark after the coin goes live
  INTERVAL: 600,            // seconds per block, like Bitcoin
  HALVING: 210,             // blocks per halving era (Bitcoin uses 210,000)
  SUBSIDY0: 0,              // Pumpcoin subsidy per block in era 1 (set at launch from the launch buy), halves each era
  RESERVE: 0.01,            // SOL kept in the block wallet for tx fees
  SATOSHI_BPS: 500,         // 5% of every block -> Satoshi's share (Satoshi mined ~5% of all BTC)
  MIN_HOLD: 100000,         // tokens needed to mine (0.01% of supply)
  MIN_REWARD: 0.001,        // below this a block is empty and the reward rolls over
  EXCLUDE: [],
  RPC: 'https://solana-rpc.publicnode.com',
};
