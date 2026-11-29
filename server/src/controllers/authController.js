const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/tokens');

const MAX_SESSIONS = 5;

// Creates an access + refresh pair and stores the refresh token hash on the user.
async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const hashes = [...(user.refreshTokens || []), hashToken(refreshToken)].slice(-MAX_SESSIONS);
  user.refreshTokens = hashes;
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
}

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  // role is never accepted from the client; admins are created via the seed script / admin panel
  const user = await User.create({ name, email, password });
  const tokens = await issueTokens(user);
  res.status(201).json({ success: true, user, ...tokens });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.badRequest('Email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const tokens = await issueTokens(user);
  res.json({ success: true, user, ...tokens });
});

// POST /api/auth/refresh  -> rotates the refresh token
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.badRequest('Refresh token is required');

  const payload = verifyRefreshToken(refreshToken); // throws on invalid / expired
  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user) throw ApiError.unauthorized('User no longer exists');

  const hash = hashToken(refreshToken);
  if (!user.refreshTokens.includes(hash)) {
    // token reuse detected: revoke every session for safety
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });
    throw ApiError.unauthorized('Refresh token revoked, please log in again', { code: 'TOKEN_REVOKED' });
  }

  user.refreshTokens = user.refreshTokens.filter((h) => h !== hash);
  const tokens = await issueTokens(user);
  res.json({ success: true, user, ...tokens });
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      const user = await User.findById(payload.sub).select('+refreshTokens');
      if (user) {
        const hash = hashToken(refreshToken);
        user.refreshTokens = user.refreshTokens.filter((h) => h !== hash);
        await user.save({ validateBeforeSave: false });
      }
    } catch (_e) {
      /* an expired token is already useless: logout still succeeds */
    }
  }
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me  (protected)
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// PUT /api/auth/me  (protected) - update name and saved preferences
exports.updateMe = asyncHandler(async (req, res) => {
  const { name, preferences } = req.body;
  if (name !== undefined) req.user.name = name;
  if (preferences) {
    ['dailyBudget', 'diet', 'allergies', 'cookingFacility', 'highProtein'].forEach((k) => {
      if (preferences[k] !== undefined) req.user.preferences[k] = preferences[k];
    });
  }
  await req.user.save();
  res.json({ success: true, user: req.user });
});
