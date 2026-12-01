import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const addressSchema = new mongoose.Schema({
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: function () { return !this.googleId; }, select: false },
  googleId: { type: String, default: '' },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['user', 'driver', 'admin', 'municipality'], default: 'user' },
  addresses: [addressSchema],
  points: { type: Number, default: 0 },
  profileImage: { type: String, default: '' },
  ward: { type: String, default: 'Ward 12 - Central' },
  department: { type: String, default: 'Solid Waste Management' },
  jurisdiction: { type: String, default: 'Coimbatore Municipal Corporation' },
  accountPassword: { type: String, default: '', select: false }, // Deprecated legacy field; never expose in queries
  vehicleNumber: { type: String, default: '' },
  vehicleType: { type: String, default: '' },
  licenseNumber: { type: String, default: '' },
  isApproved: { type: Boolean, default: true },
  driverStatus: { type: String, enum: ['active', 'inactive', 'busy'], default: 'active' },
  lastLogin: { type: Date },
  loginCount: { type: Number, default: 0 },
  lastSpinAt: { type: Date, default: null },
  isDemo: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Performance Indexes for authentication seek, leaderboards, and role filtering
userSchema.index({ phone: 1 });
userSchema.index({ googleId: 1 }, { sparse: true });
userSchema.index({ role: 1, points: -1 });
userSchema.index({ driverStatus: 1 });
userSchema.index({ ward: 1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.password || !this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

// Never expose credential material when a document is serialized
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.accountPassword;
    delete ret.__v;
    return ret;
  }
});

const User = mongoose.model('User', userSchema);
export default User;
