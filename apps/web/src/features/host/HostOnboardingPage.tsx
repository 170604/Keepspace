import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hostService, type FullHostProfile } from '../../services/hostService';
import { verificationService } from '../../services/verificationService';
import { KycStatusCard } from '../verification/KycStatusCard';
import {
  individualHostOnboardingSchema,
  businessHostOnboardingSchema,
  type IndividualHostOnboardingInput,
  type BusinessHostOnboardingInput,
  type VerificationDocType,
} from '@keepspace/shared';
import {
  Building2,
  Home,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Upload,
} from 'lucide-react';

export function HostOnboardingPage() {
  const { user, profile, refreshProfileAndRoles } = useAuth();
  const navigate = useNavigate();

  const [existingProfile, setExistingProfile] = useState<FullHostProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [hostType, setHostType] = useState<'individual' | 'commercial'>('individual');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Individual Host Form State
  const [individualForm, setIndividualForm] = useState({
    bio: '',
    phoneNumber: profile?.phone_number || '',
    idDocumentType: 'aadhaar' as 'aadhaar' | 'pan',
    idDocumentNumber: '',
  });

  // Commercial Host Form State
  const [commercialForm, setCommercialForm] = useState({
    businessName: '',
    registrationNumber: '',
    gstin: '',
    panNumber: '',
    registeredAddress: '',
    businessType: 'llp' as const,
    contactPersonName: profile?.full_name || '',
    contactPersonPhone: profile?.phone_number || '',
    contactPersonEmail: user?.email || '',
  });

  // KYC File upload state
  const [kycFile, setKycFile] = useState<File | null>(null);
  const [kycDocType, setKycDocType] = useState<VerificationDocType>('aadhaar');

  useEffect(() => {
    if (user?.id) {
      loadHostProfile();
    }
  }, [user?.id]);

  const loadHostProfile = async () => {
    try {
      setLoading(true);
      if (user?.id) {
        const fullProfile = await hostService.getHostProfile(user.id);
        setExistingProfile(fullProfile);
      }
    } catch (err) {
      console.error('Failed to load host profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (hostType === 'individual') {
      const result = individualHostOnboardingSchema.safeParse({
        hostType: 'individual',
        ...individualForm,
      });

      if (!result.success) {
        setErrorMsg(result.error.errors[0]?.message || 'Please correct the form errors.');
        return;
      }
      setKycDocType(individualForm.idDocumentType);
    } else {
      const result = businessHostOnboardingSchema.safeParse({
        hostType: 'commercial',
        ...commercialForm,
        gstin: commercialForm.gstin || null,
      });

      if (!result.success) {
        setErrorMsg(result.error.errors[0]?.message || 'Please correct the business form errors.');
        return;
      }
      setKycDocType('business_registration');
    }

    setStep(3);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    if (!kycFile) {
      setErrorMsg('Please upload your verification document to complete onboarding.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      let createdHostId: string;

      if (hostType === 'individual') {
        const hostProfile = await hostService.registerIndividualHost(user.id, {
          hostType: 'individual',
          ...individualForm,
        });
        createdHostId = hostProfile.id;
      } else {
        const { hostProfile } = await hostService.registerBusinessHost(user.id, {
          hostType: 'commercial',
          ...commercialForm,
          gstin: commercialForm.gstin || null,
        });
        createdHostId = hostProfile.id;
      }

      // Upload verification document
      await verificationService.uploadKycDocument({
        userId: user.id,
        hostProfileId: createdHostId,
        documentType: kycDocType,
        file: kycFile,
      });

      await refreshProfileAndRoles();
      await loadHostProfile();
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during host registration.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="text-sm text-muted-foreground">Checking host status...</p>
        </div>
      </div>
    );
  }

  // If already registered as host, show status and management
  if (existingProfile) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-foreground">Host Onboarding & KYC</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Account registered as{' '}
              <strong className="text-foreground capitalize">
                {existingProfile.hostProfile.host_type} Host
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/host/dashboard')}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <span>Go to Host Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <KycStatusCard
          kycStatus={existingProfile.hostProfile.kyc_status}
          rejectionReason={existingProfile.hostProfile.kyc_rejection_reason}
          userId={user?.id || ''}
          hostProfileId={existingProfile.hostProfile.id}
          onRefresh={loadHostProfile}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Host Onboarding</span>
        </div>
        <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">
          List Your Space on KeepSpace
        </h1>
        <p className="text-base text-muted-foreground max-w-xl mx-auto">
          Monetize unused residential or commercial storage capacity across India with verified security and transparent pricing.
        </p>
      </div>

      {/* Stepper Progress */}
      <div className="flex items-center justify-between max-w-md mx-auto pt-2">
        {[
          { num: 1, label: 'Host Type' },
          { num: 2, label: 'Details' },
          { num: 3, label: 'Verification' },
          { num: 4, label: 'Complete' },
        ].map((item, idx) => (
          <div key={item.num} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                step >= item.num
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {step > item.num ? '✓' : item.num}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
              {item.label}
            </span>
            {idx < 3 && <div className="h-0.5 w-6 sm:w-10 bg-border" />}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Host Type Selection */}
      {step === 1 && (
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
          <h2 className="text-xl font-bold text-foreground">Select Your Host Category</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setHostType('individual')}
              className={`text-left p-6 rounded-xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                hostType === 'individual'
                  ? 'border-primary bg-primary/5 shadow-xs'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Home className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg text-foreground">Individual Host</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Rent out an empty spare room, garage, basement, closet, or balcony in your residence to neighbors.
                </p>
              </div>
              <span className="text-xs font-semibold text-primary">
                Aadhaar / PAN required
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHostType('commercial')}
              className={`text-left p-6 rounded-xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                hostType === 'commercial'
                  ? 'border-primary bg-primary/5 shadow-xs'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg text-foreground">Commercial Provider</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Operate a warehouse, self-storage business, logistics facility, or commercial storage unit.
                </p>
              </div>
              <span className="text-xs font-semibold text-secondary">
                GSTIN / Business Registration required
              </span>
            </button>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Information Form */}
      {step === 2 && (
        <form onSubmit={handleStep2Submit} className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 className="text-xl font-bold text-foreground">
              {hostType === 'individual' ? 'Individual Host Details' : 'Commercial Facility Details'}
            </h2>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Change Host Type</span>
            </button>
          </div>

          {hostType === 'individual' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  10-Digit Mobile Number (WhatsApp / Calling)
                </label>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={individualForm.phoneNumber}
                  onChange={(e) => setIndividualForm({ ...individualForm, phoneNumber: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Host Bio & Space Summary
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Introduce yourself and describe why your space is clean, safe, and convenient for storage..."
                  value={individualForm.bio}
                  onChange={(e) => setIndividualForm({ ...individualForm, bio: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                />
                <span className="text-[11px] text-muted-foreground">Min 10 characters, max 500 characters.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Identity Proof Document Type
                  </label>
                  <select
                    value={individualForm.idDocumentType}
                    onChange={(e) =>
                      setIndividualForm({
                        ...individualForm,
                        idDocumentType: e.target.value as 'aadhaar' | 'pan',
                      })
                    }
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  >
                    <option value="aadhaar">Aadhaar Card</option>
                    <option value="pan">PAN Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    {individualForm.idDocumentType === 'aadhaar' ? '12-Digit Aadhaar Number' : '10-Character PAN Number'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={individualForm.idDocumentType === 'aadhaar' ? '123456789012' : 'ABCDE1234F'}
                    value={individualForm.idDocumentNumber}
                    onChange={(e) =>
                      setIndividualForm({
                        ...individualForm,
                        idDocumentNumber: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary uppercase font-mono"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Registered Business Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Warehousing LLP"
                    value={commercialForm.businessName}
                    onChange={(e) => setCommercialForm({ ...commercialForm, businessName: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Registration Type
                  </label>
                  <select
                    value={commercialForm.businessType}
                    onChange={(e) =>
                      setCommercialForm({
                        ...commercialForm,
                        businessType: e.target.value as any,
                      })
                    }
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  >
                    <option value="sole_proprietorship">Sole Proprietorship</option>
                    <option value="partnership">Partnership Firm</option>
                    <option value="llp">Limited Liability Partnership (LLP)</option>
                    <option value="pvt_ltd">Private Limited (Pvt Ltd)</option>
                    <option value="other">Other Registered Entity</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    CIN / Registration No.
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. U12345KA2020PTC..."
                    value={commercialForm.registrationNumber}
                    onChange={(e) => setCommercialForm({ ...commercialForm, registrationNumber: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Company PAN Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AABCP1234F"
                    value={commercialForm.panNumber}
                    onChange={(e) => setCommercialForm({ ...commercialForm, panNumber: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 29AABCP1234F1Z5"
                    value={commercialForm.gstin}
                    onChange={(e) => setCommercialForm({ ...commercialForm, gstin: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Registered Commercial Address
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Plot/Survey number, Industrial Area/Road, City, State, PIN..."
                  value={commercialForm.registeredAddress}
                  onChange={(e) => setCommercialForm({ ...commercialForm, registeredAddress: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    required
                    value={commercialForm.contactPersonName}
                    onChange={(e) => setCommercialForm({ ...commercialForm, contactPersonName: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    required
                    value={commercialForm.contactPersonPhone}
                    onChange={(e) => setCommercialForm({ ...commercialForm, contactPersonPhone: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    required
                    value={commercialForm.contactPersonEmail}
                    onChange={(e) => setCommercialForm({ ...commercialForm, contactPersonEmail: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <span>Next: Upload KYC Document</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Document Upload */}
      {step === 3 && (
        <form onSubmit={handleFinalSubmit} className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground">Upload Verification Document</h2>
            <p className="text-xs text-muted-foreground">
              Files are stored in encrypted private buckets accessible only by verified KeepSpace compliance administrators.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Document Category
              </label>
              <select
                value={kycDocType}
                onChange={(e) => setKycDocType(e.target.value as VerificationDocType)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              >
                {hostType === 'individual' ? (
                  <>
                    <option value="aadhaar">Aadhaar Card (Front & Back PDF or Image)</option>
                    <option value="pan">PAN Card</option>
                  </>
                ) : (
                  <>
                    <option value="business_registration">Certificate of Incorporation / Registration</option>
                    <option value="gst_certificate">GST Registration Certificate</option>
                    <option value="pan">Company PAN Card</option>
                    <option value="lease_agreement">Property Lease Agreement / Title Deed</option>
                  </>
                )}
              </select>
            </div>

            <div className="border-2 border-dashed border-border rounded-xl p-8 text-center space-y-3 hover:border-primary/50 transition-colors">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {kycFile ? kycFile.name : 'Select or drag your verification document'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  PDF, PNG, JPG or WEBP (Max 5MB)
                </p>
              </div>
              <input
                type="file"
                required
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setKycFile(e.target.files?.[0] || null)}
                className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <button
              type="submit"
              disabled={submitting || !kycFile}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm"
            >
              <span>{submitting ? 'Submitting Application...' : 'Submit Host Application'}</span>
              <ShieldCheck className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Step 4: Completion Confirmation */}
      {step === 4 && (
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-8 text-center space-y-6 shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 mx-auto">
            <CheckCircle2 className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">
              Host Application Submitted!
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Your host profile and identity documentation have been securely recorded. Our compliance team will review your submission shortly.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-muted/60 text-xs text-muted-foreground max-w-md mx-auto text-left space-y-2">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>What happens next?</span>
            </div>
            <p>1. You can start creating your storage listings in <strong>Draft</strong> mode right now.</p>
            <p>2. Once KYC approval is granted by administrators, you can publish your listings to the public marketplace with one click.</p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/host/dashboard')}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <span>Go to Host Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
