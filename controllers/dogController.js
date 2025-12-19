const Dog = require("../models/DogModel");
const ExpressError = require("../helpers/expressError");


const dogController = {
    getNewDogForm: (req, res) => {
        res.render("newDog");
    },
    
    createDog: async (req, res, next) => {
        try {
            const { name, description } = req.body;

            if (!name?.trim() || !description?.trim()) {
                return next(new ExpressError("Name and description are required", 400)); // return next to stop the function from continuing with an error
            }
            const newDog = new Dog({ name, description, owner: req.user._id });

            await newDog.save();
            // res.status(201).json({ message: "Dog profile created successfully", dog: newDog });
            res.redirect("/dogs");
        } catch (error) {
            next(error); //next error here because there is no more code that can run after an error
        }
    },

    renderDogList: async (req, res, next) => {
        try {
            const dogs = await Dog.find().populate('owner'); //In mongoose, find() with no arguments returns all documents in the collection
            res.render("dogs", { dogs }); // res.render takes two arguments: the name of the view (dogs.ejs) and an object containing data to be passed to the view

        } catch (error) {
            next(error);
        }
    },
    

    getAdopt: async (req, res, next) => {
        try{
            const dogId = req.params.id;
            const dog = await Dog.findById(dogId);
            if(!dog){
                return next(new ExpressError("Dog not found", 404));
            }

        res.render("adoptDogForm", { dog });
        } catch(error) {
            console.error(error);
            next(error);
        }
    },

    adoptDog: async (req, res, next) => {
        try {

            const dogId = req.params.id;
            const userId = req.user._id;

            const dog = await Dog.findById(dogId);
            if (!dog) {
                return next(new ExpressError("Dog not found", 404));
            }

            if (dog.adoptedBy) {
                return next(new ExpressError("Dog has already been adopted", 400));
            }

            if (dog.owner.toString() === userId.toString()) {
                return next(new ExpressError("You cannot adopt your own dog", 400));
            }

            dog.adoptedBy = userId;
            dog.thankYouMessage = req.body.thankYouMessage || "";
            dog.status = 'Adopted'; // Update status to 'Adopted'

            await dog.save(); // Save the updated dog document to the database
            res.redirect("/dogs/dogsIHaveAdopted");
            // res.status(200).json({ message: "Dog adopted successfully", dog });
        } catch (error) {
            console.error("Error adopting dog:", error);
            next(error);
        }
    },

adoptedDogs: async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    // Total adopted dogs for the user
    const totalDogs = await Dog.countDocuments({ adoptedBy: userId });

    // Fetch only the dogs for the current page
    const adoptedDogs = await Dog.find({ adoptedBy: userId })
      .populate("owner", "username")
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalDogs / limit);

    res.render("dogsIHaveAdopted", { 
      dogs: adoptedDogs, 
      page, 
      totalPages 
    });

  } catch (error) {
    console.error("Error fetching adopted dogs:", error);
    next(error);
  }
},


allMyRegisteredDogs: async (req, res, next) => {
  try {
    const ownerId = req.user._id;
    let filter = { owner: ownerId };

    // Filter based on path
    if (req.path.endsWith("/adopted")) {
      filter.adoptedBy = { $ne: null };
      filter.status = { $ne: "Removed" };
    } else if (req.path.endsWith("/available")) {
      filter.adoptedBy = null;
      filter.status = { $ne: "Removed" };
    } else if (req.path.endsWith("/removed")) {
      filter.status = "Removed";
    }

    // Pagination parameters
    const page = parseInt(req.query.page) || 1; // default page 1
    const limit = 10; // dogs per page
    const skip = (page - 1) * limit;

    // Total number of dogs for this filter
    const totalDogs = await Dog.countDocuments(filter);

    // Get dogs for current page
    const myDogs = await Dog.find(filter)
      .populate("adoptedBy", "username")
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalDogs / limit);

    res.render("myRegisteredDogs", { 
      dogs: myDogs, 
      page, 
      totalPages 
    });

  } catch (error) {
    console.error(error);
    next(error);
  }
},


removeDog: async (req, res, next) => {
  try {
    const ownerId = req.user._id;// Logged-in user
    const dogId = req.params.id;// Dog ID from the URL

    // Find the dog and make sure the owner matches
    const dog = await Dog.findOne({ _id: dogId, owner: ownerId });

    if (!dog) {
      return next(new ExpressError("Dog not found or you are not the owner", 404));
    }

    dog.status = 'Removed'; // Soft delete by setting status to 'removed'
    await dog.save();

    res.redirect("/dogs"); // back to dog list
  } catch (error) {
    console.error("Error removing dog:", error);
    next(error);
  }
},

myDogs: (req, res) => {
    res.render("myDogs")
}

};

module.exports = dogController;