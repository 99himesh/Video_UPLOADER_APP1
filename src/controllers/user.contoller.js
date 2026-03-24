import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloundnary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import mongoose from "mongoose";

const generateAccessandRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken(); // give to user
    const refreshToken = user.generateRefreshToken();
    // refresh token set to db
    user.refreshToken = refreshToken;
    // await user.save({validateBeforeSave:false});
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    console.log(error.message);
    throw new ApiError(500, "Something went wrong while generating token");
  }
};
const registerUser = asyncHandler(async (req, res) => {
  //get user detail
  //validation
  //check if user already exist
  //check for images ,check for avtar
  //upload them to cloudnary
  //create user object =>create entry in db
  // remove password and refresh token
  // check for user creation
  // return res
  const { username, email, fullname, password } = req.body;

  if (
    [username, email, fullname, password]?.some((item) => item.trim() == "")
  ) {
    throw new ApiError(400, "All fields are required");
  }

  const checkExistingUser = await User.findOne({
    $or: [{ username }, { email }],
  });
  if (checkExistingUser) {
    throw new ApiError(409, "User already exist");
  }

  const avtarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImageLocalPath = req.files?.coverimage?.[0]?.path;

  if (!avtarLocalPath) {
    throw new ApiError(400, "Avatar is required");
  }
  const avatarCloudinary = await uploadOnCloudinary(avtarLocalPath);
  const coverImageCloundinary = await uploadOnCloudinary(coverImageLocalPath);

  if (!avatarCloudinary) {
    throw new ApiError(400, "Avatar is required");
  }

  const user = await User.create({
    fullname,
    avatar: avatarCloudinary?.url,
    coverimage: coverImageCloundinary?.url || "",
    email,
    password,
    username: username.toLowerCase(),
  });

  const createdUser = await User.findById(user?._id).select("-password ");
  if (!createdUser) {
    ApiError(500, "Something went wrong while creating user");
  }
  return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User register successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  //req body
  // check username or email  required
  // find the user
  //password check
  // access and refresh token
  // send cookies
  const { username, email, password } = req.body;
  if (!(email || username)) {
    throw new ApiError(400, "Username or  Email is required");
  }
  const user = await User.findOne({
    $or: [{ username }, { email }],
  });
  if (!user) {
    throw new ApiError(404, "User does not exist");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError("401", "Invalid user credential");
  }
  const { accessToken, refreshToken } = await generateAccessandRefreshToken(
    user?._id,
  );
  const loggedInUser = await User.findById(user?._id).select(
    "-password -refreshToken",
  );

  //set token to cookies
  const options = {
    httpOnly: true, // it can be modify by server only
    secure: true,
  };
  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        { user: loggedInUser, accessToken, refreshToken },
        "user logged in successfull",
      ),
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: { refreshToken: null },
    },
    {
      new: true,
    },
  );
  console.log(user);

  const options = {
    httpOnly: true, // it can be modify by server only
    secure: true,
  };
  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logout successfully"));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const user = await User.findById(req?.user?._id);
  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
  if (!isPasswordCorrect) {
    throw new ApiError(400, "invalid Password");
  }
  user.password = newPassword;
  await user.save({ validateBeforeSave: true });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed successfully "));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullname, email } = req.body;
    if (!fullname || !email) {
      throw new ApiError(400, "All fields are required");
    }
    const user = await User.findByIdAndUpdate(
      req.user?._id,
      {
        $set: {
          fullname,
          email,
        },
      },
      { new: true },
    ).select("-password");
    return res
      .status(200)
      .json(new ApiResponse(200, user, "Account updated successfully"));
  })


const updateAvatar = asyncHandler(async (req, res) => {
  const avatarlocalPath = req.file?.path;

  if (!avatarlocalPath) {
    throw new ApiError(400, "Avatar file is missing");
  }
  const avatar = await uploadOnCloudinary(avatarlocalPath);
  if (!avatar?.url) {
    throw new ApiError(400, "Error while uploading on avatar");
  }
  const user=await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        avatar: avatar.url,
      },
    },
    { new: true },
  ).select("-password");
   return res
  .status(200)
  .json(new ApiResponse(200,user,"avatar image update succefully"))

});

const updateCoverImage = asyncHandler(async (req, res) => {
  const coverimagelocalPath = req.file?.path;

  if (!coverimagelocalPath) {
    throw new ApiError(400, "Cover Image file is missing");
  }
  const coverImage = await uploadOnCloudinary(coverimagelocalPath);
  if (!coverImage?.url) {
    throw new ApiError(400, "Error while uploading on avatar");
  }
 const user= await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        coverImage: coverImage.url,
      },
    },
    { new: true },
  ).select("-password");
  return res
  .status(200)
  .json(new ApiResponse(200,user,"cover image update succefully"))
});



const getUserChannelProfile=asyncHandler(async(req,res)=>{
    const {username}=req.params;
    console.log(username);
    
    if(!username?.trim()){
      throw new ApiError(400, "User is missing")
    }
   const channel= await User.aggregate([
      {
        $match:{
          username:username?.trim()
        }
      },
      {
        $lookup:{
          from:"subscriptions",
          localField:"_id",
          foreignField:"channel",
          as:"subscribers"

        }
      },
      {
        $lookup:{
          from:"subscriptions",
          localField:"_id",
          foreignField:"subscriber",
          as:"subscribedTo"

        }

      },
      {
        $addFields:{
          subscriberCount:{
            $size:"$subscribers"
          },
          channelsSubscribedToCount:{
            $size:"$subscribedTo"
          },
           isSubscribed:{
            $cond:{
            if:{$in :[req.user?._id ,"$subscribers.subscriber"]},
            then:true,
           else:false
      }
      }
        }
      },
    
      {
        $project:{
          fullname:1,
          username:1,
          subscriberCount:1,
          channelsSubscribedToCount:1,
          isSubscribed:1,
          avatar:1,
          coverimage:1,
          email:1
        }
      }
    ]);
    if(!channel?.length){
      throw new ApiError(404,"channel does not exists")
    }

    return res.
    status(200)
    .json( new ApiResponse(200,channel[0],"User fetched successfully")); 
})




const getWatchHistory =asyncHandler(async(req,res)=>{
  const user=await User.aggregate([
    {
      $match:{
        _id:new mongoose.Types.ObjectId(req.user._id)
      } 
    },
    {
      $lookup:{
        from:"videos",
        localField:"watchHistory",
        foreignField:"_id",
        as:"watchHistory",
        pipeline:[
          {
            $lookup:{
               from:"users",
              localField:"owner",
              foreignField:"_id",
              as:"Owner",
              pipeline:[
                {
                  $project:{
                    fullname:1,
                    username:1,
                    avatar:1
                  }
                }
              ]
            }
          }
        ]
      }
    }
  ])
    return res
    .status(200)
    .json(new ApiResponse(200,user,"Watch history have fetched successfully"))
})

export {
  registerUser,
  loginUser,
  logoutUser,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails,
  updateAvatar,
  updateCoverImage,
  getUserChannelProfile,
  getWatchHistory
};
