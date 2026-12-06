import mongoose from 'mongoose';
import { PasswordService } from '../services/password';
//البيانات اللي هتدخل
interface UserAttrs {
  email: string;
  password: string;
}
//البيانات اللي هتخرج
interface UserModel extends mongoose.Model<UserDoc> {
  build(attrs: UserAttrs): UserDoc;
}
//البيانات اللي هتتخزن في الداتا بيز
interface UserDoc extends mongoose.Document {
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
  },
  {
    toJSON: {
      transform(doc, ret: any) {
        // delete ret._id;
        delete ret.password;
        delete ret.__v;
      },
    },
  },
);

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    const hashed = await PasswordService.hashPassword(this.get('password'));
    this.set('password', hashed);
  }
});

//الـ statics معناها إنك بتضيف Method للـ Model نفسه، مش للـ Document.
userSchema.statics.build = (attrs: UserAttrs) => {
  return new User(attrs);
};

//الـ Generic الأول UserDoc بيحدد نوع الـ Document اللي الـ Model بيتعامل معاه.
//والـ Generic الثاني UserModel بيحدد نوع الـ Model نفسه، بما فيه الـ Custom Static Methods زي build().

const User = mongoose.model<UserDoc, UserModel>('User', userSchema);

export { User };
